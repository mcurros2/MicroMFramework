import type { GridApi, SelectionSnapshot } from "kdatagrid-core";
import type { GridSelectionSnapshot } from "./types";

export function snapshot<T>(rows: readonly T[], selection: SelectionSnapshot): GridSelectionSnapshot<T> {
    return {
        count: selection.count,
        isSelected: i => selection.isSelected(i),
        sourceIndices: () => selection.sourceIndices(),
        *rows() {
            for (const sourceIndex of selection.sourceIndices()) yield { row: rows[sourceIndex], sourceIndex };
        },
    };
}

export type GridSelectionHandler<T> = (selection: GridSelectionSnapshot<T>, ordered: () => Iterable<number>) => void;

// Existing entity actions take the first selected row in display order. Capture
// that order before another sort, without expanding an unsorted Select All.
export function displayOrder<T>(selection: GridSelectionSnapshot<T>, api: GridApi<T>) {
    if (!api.sorting.get().length) return selection.sourceIndices;
    const indices = Array.from(selection.sourceIndices());
    indices.sort((a, b) => api.view.getViewIndex(a)! - api.view.getViewIndex(b)!);
    return () => indices;
}
