import { useCallback } from "react";
import { MicroMRequestOptions, ValuesObject } from "../../client";
import { Entity, EntityDefinition } from "../../Entity";
import { useExecuteEntityOperation } from "./useExecuteEntityOperation";

export function useExecuteEdit(entity: Entity<EntityDefinition>) {
    const request = useCallback((
        signal: AbortSignal,
        recordsSelection?: ValuesObject[],
        requestOptions?: MicroMRequestOptions
    ) => entity.API.editData(signal, recordsSelection, requestOptions), [entity]);

    return useExecuteEntityOperation('edit', request);
}
