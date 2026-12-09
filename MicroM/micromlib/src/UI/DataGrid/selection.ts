import type { Value, ValuesObject, ValuesRecord } from "../../client";
import { type EntityView, extractCompoundRecordKeys } from "../../Entity";
import type { GridSelectionSnapshot } from "../Grid";
import type { DataGridSelectionSnapshot } from "./DataGrid.types";

export function recordKeys(view: EntityView, row: Record<number, unknown>): ValuesObject {
    const keys: ValuesObject = {};
    for (const [name, index] of Object.entries(view.keyMappings)) {
        if (index in row) keys[name] = row[index] as Value;
    }
    for (const [name, group] of Object.entries(view.compoundKeyGroups ?? {})) {
        const compound = extractCompoundRecordKeys(row, group);
        if (compound) Object.assign(keys, compound);
        else console.warn(`DataGrid: incomplete compound key '${name}' in view '${view.name}'.`);
    }
    return keys;
}

export function entitySelection(view: EntityView | undefined, selection: GridSelectionSnapshot<ValuesRecord>): DataGridSelectionSnapshot {
    return {
        ...selection,
        *keys() {
            if (view) for (const { row } of selection.rows()) yield recordKeys(view, row);
        },
    };
}
