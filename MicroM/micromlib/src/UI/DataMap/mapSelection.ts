import type { SelectionSnapshot } from "kdatagrid-core";
import type { MarkerProps, SelectedMarkerProps } from "../GoogleMaps";

export function sameIndices(a: readonly number[], b: readonly number[]) {
    return a === b || (a.length === b.length && a.every((value, i) => value === b[i]));
}

export function validSelection(indices: readonly number[], count: number, single: boolean) {
    const valid = new Set<number>();
    for (const index of indices) {
        if (!Number.isInteger(index) || index < 0 || index >= count) continue;
        valid.add(index);
        if (single) break;
    }
    return Array.from(valid);
}

// Marker labels and actions follow the order of selection. A range or Select
// All can add several rows at once, in the grid's current display order.
export function mergeSelection(previous: readonly number[], incoming: Iterable<number>) {
    const added = new Set(incoming);
    const retained = previous.filter(index => added.delete(index));
    return retained.concat(Array.from(added));
}

export function mapSnapshot(indices: readonly number[]): SelectionSnapshot {
    const selected = new Set(indices);
    let sorted: number[] | undefined;
    return {
        count: selected.size,
        isSelected: index => selected.has(index),
        *sourceIndices() {
            sorted ??= Array.from(selected).sort((a, b) => a - b);
            yield* sorted;
        },
    };
}

export function markSelection(markers: readonly MarkerProps[], indices: readonly number[]): SelectedMarkerProps {
    const result: SelectedMarkerProps = {};
    if (!indices.length) return result;
    const order = new Map(indices.map((index, i) => [index, i]));
    for (const marker of markers) {
        const { recordIndex, dataSetId = "" } = marker;
        if (recordIndex === undefined) continue;
        const selectedOrder = order.get(recordIndex);
        if (selectedOrder === undefined) continue;
        const group = result[dataSetId] ??= {};
        group[recordIndex] = {
            ...marker, selectedOrder,
            selectedMarkerOptions: { ...marker.selectedMarkerOptions, label: String(selectedOrder) },
        };
    }
    return result;
}
