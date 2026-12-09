import type { GridApi } from "kdatagrid-core";
import type { GridCell, GridColumn } from "./types";

export function cellContext<T>(column: GridColumn<T>, row: T, sourceIndex: number, formattedValue: unknown): GridCell<T> {
    const value = column.valueAccessor ? column.valueAccessor(row) : row[column.field as keyof T];
    return { row, sourceIndex, field: column.field, value, formattedValue: String(formattedValue ?? "") };
}

function quote(text: string) {
    return /["\t\r\n]/.test(text) ? '"' + text.replace(/"/g, '""') + '"' : text;
}

/** Read the logical view, including selected rows that have no DOM node. */
export function selectionText<T>(api: GridApi<T>, columns: readonly GridColumn<T>[], offset: number): string | undefined {
    const selected = api.selection.getSnapshot();
    const visible = api.columns.getVisibleOrder().filter(i => api.columns.get(i).kind === "data");
    if (!selected.count || !visible.length) return;

    const indices = Array.from(selected.sourceIndices());
    if (api.sorting.get().length) indices.sort((a, b) => api.view.getViewIndex(a)! - api.view.getViewIndex(b)!);
    const lines = [visible.map(i => quote(api.columns.get(i).header)).join("\t")];
    for (const sourceIndex of indices) {
        const row = api.data.getRow(sourceIndex);
        lines.push(visible.map(columnIndex => {
            const column = columns[columnIndex - offset];
            const display = api.data.getDisplayValue({ sourceIndex, columnIndex });
            return quote(column.copyValue
                ? column.copyValue(cellContext(column, row, sourceIndex, display))
                : String(display ?? ""));
        }).join("\t"));
    }
    return lines.join("\r\n");
}
