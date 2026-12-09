import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import type { GridCell, GridColumn, GridColumnFormat, GridColumnRender, GridRecord } from "./types";

// Only historical w2ui callbacks need projected records and one-based recid.
// Include hidden fields, which can hold entity keys.
function recordFor<T>(row: T, index: number, columns: readonly GridColumn<T>[]): GridRecord {
    const record: GridRecord = { recid: index + 1 };
    for (const { field } of columns) record[field] = row[field as keyof T];
    return record;
}

export function legacySelection<T>(rows: readonly T[], indices: Iterable<number>, columns: readonly GridColumn<T>[]) {
    return Array.from(indices, i => recordFor(rows[i], i, columns));
}

function escape(text: string) {
    return text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
        .replaceAll('"', "&quot;").replaceAll("'", "&#039;");
}

function link(text: string, email: boolean) {
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(text)) return;
    const href = (email ? "mailto:" : "") + encodeURI(text);
    return /^(?:https?:|mailto:|tel:)/i.test(href) || !/^[^/?#]*:/.test(href) ? href : undefined;
}

// Legacy callbacks receive the formatted, HTML-escaped string that w2ui used
// for the cell, even for a boolean SQL value. New renderCell callbacks receive the original value and display text.
function legacyValue(format: GridColumnFormat | undefined, text: string, checked: boolean) {
    if (format === "check") return checked ? "✓" : "";
    if (format === "html") return text;
    if (format === "image") return text ? '<img class="" src="' + encodeURI(text) + '" loading="lazy">' : "";
    if ((format === "url" || format === "email") && text) {
        const href = link(text, format === "email");
        if (href) return '<a href="' + href + '">' + escape(encodeURI(text)) + '</a>';
    }
    return escape(text);
}

function LegacyCell({ render, value, record, field }: {
    render: GridColumnRender, value: string, record: GridRecord, field: string,
}) {
    const host = useRef<HTMLDivElement>(null);
    const [content, setContent] = useState<ReactNode>(null);
    // Some existing callbacks use the live element argument. Invoke after
    // mounting, within the same React tree and Mantine provider as the grid.
    useLayoutEffect(() => {
        const element = host.current!;
        const result = render(value, element, record, field);
        setContent(result);

        // w2ui callbacks painted the whole cell, including empty cells. Keep
        // their private host for DOM access, but paint its parent grid cell.
        // Release our properties when virtualization reuses that cell.
        const cell = element.closest<HTMLElement>(".kdg-cell");
        const background = element.style.backgroundColor;
        if (!cell || !background) return;
        cell.style.setProperty("--mm-grid-background", background);
        element.style.backgroundColor = "";
        cell.classList.add("mm-grid-painted");
        return () => {
            cell.style.removeProperty("--mm-grid-background");
            cell.classList.remove("mm-grid-painted");
        };
    }, [render, value, record, field]);
    return <div ref={host}>{content}</div>;
}

export function prepareColumn<T>(column: GridColumn<T>, columns: readonly GridColumn<T>[]): GridColumn<T> {
    const { field, sqlType, format, render, renderCell } = column;
    if (renderCell && render) throw new Error("Use either renderCell or render for column " + field);
    if (renderCell || (!render && (!format || format === "string"))) return column;
    const checked = (cell: GridCell<T>) => Boolean(sqlType ? cell.formattedValue : cell.value);
    const definition = { ...column };
    if (render) {
        definition.renderCell = cell => <LegacyCell render={render} field={field}
            value={legacyValue(format, cell.formattedValue, checked(cell))}
            record={recordFor(cell.row, cell.sourceIndex, columns)} />;
    } else if (format === "check") {
        definition.renderCell = cell => checked(cell) ? "✓" : "";
    } else if (format === "image") {
        definition.renderCell = cell => cell.formattedValue ? <img src={cell.formattedValue} loading="lazy" alt="" /> : null;
    } else if (format === "html") {
        // Explicit opt-in retained for trusted markup in existing applications.
        definition.renderCell = cell => <span dangerouslySetInnerHTML={{ __html: cell.formattedValue }} />;
    } else if (format === "url" || format === "email") {
        definition.renderCell = ({ formattedValue: text }) => {
            const href = text && link(text, format === "email");
            return href ? <a href={href}>{encodeURI(text)}</a> : text;
        };
    }
    if (format === "check") definition.copyValue ??= cell => checked(cell) ? "✓" : "";
    if (format === "html") definition.copyValue ??= cell =>
        new DOMParser().parseFromString(cell.formattedValue, "text/html").body.textContent ?? "";
    return definition;
}
