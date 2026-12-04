import { useCallback } from "react";
import { Entity, EntityDefinition } from "../../Entity";
import { useExecuteEntityOperation } from "./useExecuteEntityOperation";

export function useExecuteGet(entity: Entity<EntityDefinition>) {
    const request = useCallback((signal: AbortSignal) => entity.API.getData(signal), [entity]);
    return useExecuteEntityOperation('get', request);
}
