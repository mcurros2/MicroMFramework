import { type AnyColumnDefinition, type ColumnDefinition, type RendererContext, textRenderer } from "kdatagrid-core";
import { createSelectionCheckboxColumn, reactRenderer } from "kdatagrid-react";
import { createContext, useContext } from "react";
import type { Value } from "../../client";
import type { useLocaleFormat } from "../Core/useLocaleFormat";
import { cellContext } from "./clipboard";
import type { GridColumn } from "./types";

// Portals follow the latest render callback (including its React closures) without
// recreating a grid when a parent renders an inline function.
export const ColumnsContext = createContext<unknown>(null);

function Cell<T>({ index, row, sourceIndex, display }: { index: number, row: T, sourceIndex: number, display: unknown }) {
    const columns = useContext(ColumnsContext) as readonly GridColumn<T>[];
    const column = columns[index];
    return <>{column.renderCell?.(cellContext(column, row, sourceIndex, display))}</>;
}

export function sameSchema<T>(a: readonly GridColumn<T>[], b: readonly GridColumn<T>[]) {
    return a === b || (a.length === b.length && a.every((left, i) => {
        const right = b[i];
        if (!!left.renderCell !== !!right.renderCell) return false;
        const keys = Object.keys({ ...left, ...right }) as (keyof GridColumn<T>)[];
        return keys.every(key => key === "hidden" || key === "render" || key === "renderCell" || key === "copyValue" || left[key] === right[key]);
    }));
}

export function buildColumns<T>(columns: readonly GridColumn<T>[], locale: ReturnType<typeof useLocaleFormat>) {
    if (new Set(columns.map(column => column.field)).size !== columns.length)
        throw new Error("Grid columns must have unique fields.");
    let rem: number | undefined;
    function toPixels(value: GridColumn["autoSizeMax"]) {
        if (typeof value !== "string") return value;
        const amount = value.slice(0, -3);
        if (!value.endsWith("rem") || !amount.trim() || !Number.isFinite(Number(amount)))
            throw new Error("Invalid autoSizeMax. Use a number in pixels or a rem value.");
        rem ??= parseFloat(getComputedStyle(document.documentElement).fontSize);
        return Number(amount) * rem;
    }

    const collator = new Intl.Collator(locale.locale, { sensitivity: "accent" });
    const definitions: AnyColumnDefinition<T>[] = columns.map((column, index): ColumnDefinition<T> => {
        const { field, text, sqlType, format, formatValue, render: _render, renderCell, copyValue: _copyValue,
            hidden, autoSizeMax, getPreferredWidth, ...options } = column;
        const read = column.valueAccessor ?? ((row: T) => row[field as keyof T]);
        const native = (value: unknown) => sqlType && value != null ? locale.getNativeValue(value as Value, sqlType) : value;
        const sortValue = column.sortValueAccessor ?? ((row: T) => {
            const value = read(row);
            // Preserve integral SQL keys beyond JavaScript's safe integer range.
            if (sqlType === "bigint" && typeof value === "string" && /^-?\d+$/.test(value)) return BigInt(value);
            return native(value);
        });
        // Delegate text measurement to KDataGrid with the original context.
        // It includes theme fonts, per-row styles, padding and borders without
        // mounting React cells or reading each row's DOM.
        const preferredWidth = (display: unknown, context: RendererContext<T>) => {
            const measureText = (value: string) => textRenderer.getPreferredWidth!(value, context)!;
            const { row, sourceIndex } = context;
            if (getPreferredWidth) return getPreferredWidth(cellContext(column, row, sourceIndex, display), measureText);
            if (format === "image" || format === "html") return display ? column.width ?? 140 : undefined;
            return measureText(format === "check" ? (display ? "✓" : "") : String(display ?? ""));
        };
        return {
            ...options,
            header: text,
            maxAutoSizeWidth: toPixels(autoSizeMax),
            visible: !hidden,
            valueAccessor: read,
            autoSizeMode: "displayedCells",
            displayFormatter: (value, row) => {
                if (formatValue) return formatValue(value, row);
                if (value == null) return "";
                return sqlType && sqlType !== "bigint" ? locale.formatValue(native(value) as Value, sqlType) : String(value);
            },
            sortValueAccessor: sortValue,
            comparator: column.comparator ?? ((a, b, direction) => {
                const x = sortValue(a), y = sortValue(b);
                const emptyX = x == null || x === "", emptyY = y == null || y === "";
                if (emptyX || emptyY) return Number(emptyX) - Number(emptyY);
                const order = typeof x === "string" && typeof y === "string"
                    ? collator.compare(x.trim(), y.trim())
                    : x < y ? -1 : x > y ? 1 : 0;
                return direction === "asc" ? order : -order;
            }),
            renderer: renderCell ? reactRenderer<T>((display, { row, sourceIndex }) =>
                <Cell index={index} row={row} sourceIndex={sourceIndex} display={display} />, {
                getPreferredWidth: preferredWidth,
            }) : getPreferredWidth ? { ...textRenderer, getPreferredWidth: preferredWidth } : undefined,
        };
    });
    definitions.unshift(createSelectionCheckboxColumn<T>({ frozen: true, reorderable: false }));
    return definitions;
}
