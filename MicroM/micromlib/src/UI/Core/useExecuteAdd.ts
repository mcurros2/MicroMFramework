import { useCallback } from "react";
import { MicroMRequestOptions, ValuesObject } from "../../client";
import { Entity, EntityDefinition } from "../../Entity";
import { useExecuteEntityOperation } from "./useExecuteEntityOperation";

export function useExecuteAdd(entity: Entity<EntityDefinition>) {
    const request = useCallback((
        signal: AbortSignal,
        recordsSelection?: ValuesObject[],
        ignoreRecordExists?: boolean,
        requestOptions?: MicroMRequestOptions
    ) => entity.API.addData(signal, recordsSelection, ignoreRecordExists, requestOptions), [entity]);

    return useExecuteEntityOperation('add', request);
}
