import { useCallback } from "react";
import { ValuesObject } from "../../client";
import { Entity, EntityDefinition } from "../../Entity";
import { useExecuteEntityOperation } from "./useExecuteEntityOperation";

export function useExecuteDelete(entity: Entity<EntityDefinition>) {
    const request = useCallback((
        signal: AbortSignal,
        recordsSelection?: ValuesObject[],
        parentKeys?: ValuesObject | null
    ) => entity.API.deleteData(recordsSelection, signal, parentKeys), [entity]);

    return useExecuteEntityOperation('delete', request);
}
