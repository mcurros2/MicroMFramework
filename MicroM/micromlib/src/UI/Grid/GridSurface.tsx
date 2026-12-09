import type { GridApi } from "kdatagrid-core";
import { KDataGrid } from "kdatagrid-react";
import { useLayoutEffect, useRef, useState } from "react";
import { useLocaleFormat } from "../Core/useLocaleFormat";
import { selectionText } from "./clipboard";
import { buildColumns, ColumnsContext, sameSchema } from "./columns";
import type { GridSelectionHandler } from "./selection";
import { displayOrder, snapshot } from "./selection";
import { useGridClassName } from "./styles";
import type { GridColumn, GridOptions } from "./types";
import { createView } from "./view";

const empty: never[] = [];

export type SurfaceProps<T> = GridOptions<T> & {
    columns: readonly GridColumn<T>[];
    rows: readonly T[];
    onGridSelection?: GridSelectionHandler<T>;
};

// The first logical column is always the checkbox. Hiding it keeps data indices,
// selection and keyboard focus stable when the toolbar toggles it.
export function GridSurface<T>(options: SurfaceProps<T>) {
    const { columns, selectionMode, timeZoneOffset = 0 } = options;
    const locale = useLocaleFormat({ timeZoneOffset });
    const single = selectionMode === "single";
    const minHeight = options.minRowHeight ?? (options.compact ? 24 : 32);
    const [schema, setSchema] = useState(() => ({
        key: 0, columns, single, minHeight, timeZoneOffset, locale: locale.locale,
        definitions: buildColumns(columns, locale),
    }));
    // KDataGrid takes structural options at mount. Data, visibility, appearance
    // and React callbacks can change independently of that lifetime.
    if (schema.single !== single || schema.minHeight !== minHeight || schema.timeZoneOffset !== timeZoneOffset ||
        schema.locale !== locale.locale || !sameSchema(schema.columns, columns)) {
        setSchema({ key: schema.key + 1, columns, single, minHeight, timeZoneOffset, locale: locale.locale,
            definitions: buildColumns(columns, locale) });
    }

    const [view] = useState(createView<T>);
    // Remount the synchronization effects together with the engine. React Strict
    // Mode replays layout effects on newly mounted subtrees independently.
    return <MountedGrid key={schema.key} options={options} definitions={schema.definitions} sizingColumns={schema.columns} view={view} />;
}

function revealRestoredCell<T>(api: GridApi<T>, host: HTMLElement) {
    const cell = api.navigation.getCurrentCell();
    if (!cell) return;

    // getHeaderRect returns null for an offscreen column. For a visible column wider
    // than the available space, aligning either edge would move the user's reading position.
    const column = api.columns.getHeaderRect(cell.columnIndex);
    if (column) {
        const header = host.querySelector(".kdg-header-row")?.getBoundingClientRect();
        const spacer = host.querySelector(".kdg-header-spacer")?.getBoundingClientRect();
        if (header && spacer && column.width > header.width - spacer.width) {
            api.viewport.ensureRowVisible(cell.sourceIndex);
            return;
        }
    }
    api.viewport.ensureCellVisible(cell);
}

function MountedGrid<T>({ options, definitions, sizingColumns, view }: {
    options: SurfaceProps<T>;
    definitions: ReturnType<typeof buildColumns<T>>;
    sizingColumns: SurfaceProps<T>["columns"];
    view: ReturnType<typeof createView<T>>;
}) {
    const { rows, columns, showSelectCheckbox, selectionMode, gridHeight, autoSizeColumnsOnLoad = true, autoSizeSampleRows = 100 } = options;
    const single = selectionMode === "single";
    const minHeight = options.minRowHeight ?? (options.compact ? 24 : 32);
    const className = useGridClassName(options);
    const host = useRef<HTMLDivElement>(null);
    const apiRef = useRef<GridApi<T>>(null);
    const revealAfterSizing = useRef(false);

    function publish(api: GridApi<T>) {
        const current = api.selection.getSnapshot();
        if (!view.selection(current)) return;
        const result = snapshot(rows, current);
        options.onGridSelection?.(result, displayOrder(result, api));
        options.onSelectionSnapshot?.(result);
    }

    const visibility = (showSelectCheckbox ? "1" : "0") + columns.map(c => c.hidden ? "0" : "1").join("");
    useLayoutEffect(() => {
        const api = apiRef.current!;
        const result = view.sync(api, options, visibility);
        if (!result) return;
        if (result.revealAfterSizing !== undefined) revealAfterSizing.current = result.revealAfterSizing;
        if (result.notify) publish(api);
    });

    // Wait for a measurable tab or modal. Only a deliberate user resize owns
    // the width across refreshes. Programmatic autosize must never claim it.
    useLayoutEffect(() => {
        if (!autoSizeColumnsOnLoad && !revealAfterSizing.current) return;
        const box = host.current!;
        const api = apiRef.current!;
        let measured = false;
        const measure = () => {
            if (!box.clientWidth || !box.clientHeight) { measured = false; return; }
            if (measured) return;
            measured = true;
            if (autoSizeColumnsOnLoad) {
                const indices: number[] = [];
                sizingColumns.forEach((c, i) => {
                    if (c.width === undefined && !view.hasWidth(c.field) && api.columns.isVisible(i + 1)) indices.push(i + 1);
                });
                api.columns.autoSizeAll("displayedCells", indices);
            }
            if (revealAfterSizing.current) {
                revealAfterSizing.current = false;
                revealRestoredCell(api, box);
                if (!autoSizeColumnsOnLoad) observer.disconnect();
            }
        };
        const observer = new ResizeObserver(measure);
        observer.observe(box);
        measure();
        return () => observer.disconnect();
    }, [sizingColumns, rows, visibility, autoSizeColumnsOnLoad, autoSizeSampleRows, className, view]);

    return (
        <div ref={host} style={{ height: gridHeight === "flex-grow" ? "100%" : gridHeight === undefined || gridHeight === "auto" ? "50vh" : gridHeight }}
            onCopy={event => {
                const target = event.target as HTMLElement;
                if (event.defaultPrevented || target.isContentEditable || target.closest("input, textarea, select") ||
                    target.ownerDocument.getSelection()?.toString()) return;
                const text = selectionText(apiRef.current!, columns, 1);
                if (text === undefined) return;
                event.clipboardData.setData("text/plain", text);
                event.preventDefault();
            }}>
            <ColumnsContext.Provider value={columns}>
                <KDataGrid<T> apiRef={apiRef} dataset={empty} columns={definitions}
                    className={className} multiSelect={!single} minRowHeight={minHeight}
                    autoSizeSampleRows={autoSizeSampleRows}
                    currentCellIndicator={options.currentCellIndicator} currentRowIndicator={options.currentRowIndicator}
                    onSelectionChange={({ api }) => { publish(api); }}
                    onColumnResizeEnd={({ columnIndex, finalWidth }) => {
                        if (columnIndex) view.resize(columns[columnIndex - 1].field, finalWidth);
                    }}
                    onColumnOrderChange={({ current }) => {
                        view.reorder(current.filter(i => i > 0).map(i => columns[i - 1].field));
                    }}
                    onSortChange={({ current }) => {
                        view.sort(current.map(s => ({ field: columns[s.columnIndex - 1].field, direction: s.direction })));
                    }}
                    onCurrentCellChange={({ current }) => {
                        view.focus(current ? { sourceIndex: current.sourceIndex, field: columns[current.columnIndex - 1]?.field } : undefined);
                    }}
                    onFirstVisibleRowChange={({ current }) => { view.scroll(current?.sourceIndex); }}
                    onDoubleClick={({ api, target }) => {
                        if (target.kind !== "cell" && target.kind !== "row") return;
                        const { sourceIndex } = target;
                        api.selection.replace([sourceIndex]);
                        options.onDoubleClick?.({ row: rows[sourceIndex], sourceIndex });
                    }}
                />
            </ColumnsContext.Provider>
        </div>
    );
}
