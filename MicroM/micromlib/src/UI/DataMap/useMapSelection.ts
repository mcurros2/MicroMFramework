import { type SetStateAction, useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { ValuesRecord } from "../../client";
import type { DataGridProps } from "../DataGrid";
import type { MarkerProps } from "../GoogleMaps";
import { type GridSelectionHandler, snapshot } from "../Grid/selection";
import { mapSnapshot, markSelection, mergeSelection, sameIndices, validSelection } from "./mapSelection";

const empty: ValuesRecord[] = [];

// Each map view owns its ordered indices, even while the grid tab is hidden.
// The old w2ui bridge copied whole rows just to translate recordIndex to recid.
export function useMapSelection(
    rows: ValuesRecord[] = empty, markers: MarkerProps[],
    { selectionMode, autoSelectFirstRow = false, preserveSelection = true }: Pick<DataGridProps, "selectionMode" | "autoSelectFirstRow" | "preserveSelection">,
    onChange: GridSelectionHandler<ValuesRecord>,
) {
    const single = selectionMode === "single";
    const [state, setState] = useState(() => ({
        rows, single, autoSelectFirstRow, indices: autoSelectFirstRow && rows.length ? [0] : [],
    }));
    if (state.rows !== rows || state.single !== single || state.autoSelectFirstRow !== autoSelectFirstRow) {
        const indices = validSelection(state.rows !== rows && !preserveSelection ? [] : state.indices, rows.length, single);
        if (autoSelectFirstRow && rows.length && !indices.length) indices.push(0);
        setState({ rows, single, autoSelectFirstRow, indices });
    }

    const setSelectedIndices = useCallback((update: SetStateAction<readonly number[]>) => {
        setState(previous => {
            const next = typeof update === "function" ? update(previous.indices) : update;
            const indices = validSelection(next, previous.rows.length, previous.single);
            return sameIndices(previous.indices, indices) ? previous : { ...previous, indices };
        });
    }, []);

    const toggleMarker = useCallback((_record: ValuesRecord, index: number) => {
        // Markers can outlive a change of selection mode.
        setState(previous => {
            if (!Number.isInteger(index) || index < 0 || index >= previous.rows.length) return previous;
            const indices = previous.indices.includes(index)
                ? previous.indices.filter(i => i !== index)
                : previous.single ? [index] : [...previous.indices, index];
            return { ...previous, indices };
        });
        return null;
    }, []);

    // Grid changes must reach actions before a double click runs. Changes from
    // markers and refreshes arrive through layout, without echoing a grid event.
    const published = useRef<{ rows: ValuesRecord[], indices: readonly number[] }>();
    function publish(indices: readonly number[]) {
        const previous = published.current;
        if (previous?.rows === rows && sameIndices(previous.indices, indices)) return;
        published.current = { rows, indices };
        if (indices.length || previous?.indices.length) onChange(snapshot(rows, mapSnapshot(indices)), () => indices);
    }
    useLayoutEffect(() => { publish(state.indices); });

    const onGridSelection: GridSelectionHandler<ValuesRecord> = (_selection, ordered) => {
        const indices = mergeSelection(state.indices, ordered());
        if (sameIndices(state.indices, indices)) return;
        setSelectedIndices(indices);
        publish(indices);
    };
    const selectedMarkers = useMemo(() => markSelection(markers, state.indices), [markers, state.indices]);
    return { selectedIndices: state.indices, setSelectedIndices, onGridSelection, toggleMarker, selectedMarkers };
}
