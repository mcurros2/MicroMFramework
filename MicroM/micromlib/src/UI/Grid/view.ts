import type { GridApi, SelectionSnapshot, SortDirection } from "kdatagrid-core";
import type { SurfaceProps } from "./GridSurface";

interface SavedView<T> {
    api?: GridApi<T>;
    rows?: readonly T[];
    selectedIndices?: readonly number[];
    selection?: SelectionSnapshot;
    visibility?: string;
    autoSelect?: boolean;
    syncing: boolean;
    widths: Map<string, number>;
    order: string[];
    sort: { field: string, direction: SortDirection }[];
    first?: number;
    current?: { sourceIndex: number, field?: string };
}


function* validIndices(indices: Iterable<number>, count: number, single: boolean) {
    for (const index of indices) {
        if (!Number.isInteger(index) || index < 0 || index >= count) continue;
        yield index;
        if (single) return;
    }
}


function restoreSelection<T>(api: GridApi<T>, saved: SavedView<T>, options: SurfaceProps<T>) {
    const { rows, selectedIndices, preserveSelection = true, autoSelectFirstRow = true } = options;
    const single = options.selectionMode === "single";
    const changed = rows !== saved.rows;
    const previous = saved.selection;
    let replaced = false;
    if (selectedIndices !== undefined) {
        replaced = api.selection.replace(validIndices(selectedIndices, rows.length, single));
    } else if ((!changed || preserveSelection) && previous?.count) {
        if (!single && previous.count === saved.rows?.length && rows.length === previous.count) api.selection.selectAll();
        else api.selection.replace(validIndices(previous.sourceIndices(), rows.length, single));
    }
    if ((changed || !saved.autoSelect) && autoSelectFirstRow && rows.length && !api.selection.getCount() &&
        selectedIndices === undefined) api.selection.select(0);

    const count = api.selection.getCount();
    if (changed) return !!(count || previous?.count);
    if (count !== previous?.count) return true;
    if (api !== saved.api) return false;
    return replaced;
}

function firstSelected<T>(api: GridApi<T>): number | undefined {
    for (const index of api.selection.getSnapshot().sourceIndices()) return index;
    return undefined;
}

function revealSelection<T>(api: GridApi<T>) {
    const sourceIndex = firstSelected(api);
    if (sourceIndex === undefined) return;
    api.viewport.ensureRowVisible(sourceIndex);
    const columnIndex = api.columns.getVisibleOrder()[0];
    if (columnIndex !== undefined) api.navigation.setCurrentCell({ sourceIndex, columnIndex }, { ensureVisible: false });
}

// The current cell can be outside the selection. Keep its source row and field
// independently of selection order, sorting and the column's display position.
function restorePosition<T>(
    api: GridApi<T>, { first, current }: Pick<SavedView<T>, "first" | "current">,
    fields: ReadonlyMap<string, number>, count: number, reveal: boolean,
) {
    if (!count) return false;
    if (first !== undefined && first < count) api.viewport.setFirstVisibleRow(first);

    const sourceIndex = current && current.sourceIndex < count ? current.sourceIndex : firstSelected(api);
    if (sourceIndex === undefined) return false;
    const previous = current && (current.field === undefined ? 0 : fields.get(current.field));
    const columnIndex = previous !== undefined && api.columns.isVisible(previous) ? previous : api.columns.getVisibleOrder()[0];
    if (columnIndex === undefined) return false;

    api.navigation.setCurrentCell({ sourceIndex, columnIndex }, { ensureVisible: false });
    // Autosize measures the displayed rows. Reveal the column once those widths are final.
    if (reveal) api.viewport.ensureRowVisible(sourceIndex);
    return reveal;
}

/** Reconcile only changed inputs. Suppress intermediate notifications while
 * the dataset, view and selection move to the same generation. */
function syncView<T>(api: GridApi<T>, saved: SavedView<T>, options: SurfaceProps<T>, visibility: string) {
    const { columns, rows, selectedIndices, showSelectCheckbox, autoSelectFirstRow = true, preserveSelection = true } = options;
    const mounted = api !== saved.api;
    const changed = saved.rows !== rows;
    const updateSelection = mounted || changed || selectedIndices !== saved.selectedIndices || autoSelectFirstRow !== saved.autoSelect;
    if (!updateSelection && saved.visibility === visibility) return;

    const position = saved.rows?.length && (!changed || preserveSelection)
        ? { first: saved.first, current: saved.current } : undefined;
    const fields = mounted || changed ? new Map(columns.map((c, i) => [c.field, i + 1])) : undefined;
    let notify = false;
    let reveal = false;
    saved.syncing = true;
    try {
        api.batch(() => {
            if (mounted || saved.visibility !== visibility) {
                api.columns.setVisible(0, !!showSelectCheckbox);
                columns.forEach((c, i) => {
                    api.columns.setVisible(i + 1, !c.hidden);
                    const width = saved.widths.get(c.field);
                    if (mounted && width !== undefined) api.columns.setWidth(i + 1, width);
                });
            }
            if (fields) {
                if (mounted && saved.order.length) {
                    const order = Array.from(new Set([...saved.order, ...fields.keys()])).filter(f => fields.has(f));
                    api.columns.setOrder([0, ...order.map(f => fields.get(f)!)]);
                }
                api.data.setDataset(rows);
                api.sorting.set(saved.sort.flatMap(({ field, direction }) => {
                    const columnIndex = fields.get(field);
                    return columnIndex && api.columns.get(columnIndex).sortable ? [{ columnIndex, direction }] : [];
                }));
            }
            if (!updateSelection) return;
            notify = restoreSelection(api, saved, options);
            if (fields && position) {
                reveal = restorePosition(api, position, fields, rows.length, preserveSelection);
            } else if (notify) revealSelection(api);
        });
        Object.assign(saved, { api, rows, selectedIndices, visibility, autoSelect: autoSelectFirstRow, selection: api.selection.getSnapshot() });
    } finally {
        saved.syncing = false;
    }
    // A controlled selection update can arrive while a hidden grid still awaits measurement.
    return { notify, revealAfterSizing: fields ? reveal : undefined };
}

// Keep state private to one MicroM grid across KDataGrid remounts. The engine
// reports logical column indices, while saved preferences follow field names.
export function createView<T>() {
    const saved: SavedView<T> = { syncing: false, widths: new Map(), order: [], sort: [] };
    return {
        sync: (api: GridApi<T>, options: SurfaceProps<T>, visibility: string) =>
            syncView(api, saved, options, visibility),
        selection(selection: SelectionSnapshot) {
            if (saved.syncing) return false;
            saved.selection = selection;
            return true;
        },
        hasWidth: (field: string) => saved.widths.has(field),
        resize(field: string, width: number) { saved.widths.set(field, width); },
        reorder(fields: string[]) { saved.order = fields; },
        sort(criteria: SavedView<T>["sort"]) { saved.sort = criteria; },
        focus(cell: SavedView<T>["current"]) { saved.current = cell; },
        scroll(index: number | undefined) { saved.first = index; },
    };
}
