import { useCallback, useEffect, useRef, useState } from "react";
import { DBStatus, OperationStatus, toDBStatusMicroMError, toMicroMError } from "../../client";
import { ExecuteInFlight, ExecuteRequest } from "./executeRequest";

export function useExecuteEntityOperation<T, TArgs extends unknown[]>(
    operationType: 'get' | 'add' | 'edit' | 'delete',
    request: (signal: AbortSignal, ...args: TArgs) => Promise<T>
) {
    const [status, setStatus] = useState<OperationStatus<T>>({ loading: false, operationType });
    const statusRef = useRef(status);
    const mounted = useRef(false);
    const inFlight = useRef<ExecuteInFlight<ExecuteRequest>>();

    const updateStatus = useCallback((newStatus: OperationStatus<T>) => {
        statusRef.current = newStatus;
        if (mounted.current) setStatus(newStatus);
    }, []);

    useEffect(() => {
        mounted.current = true;

        return () => {
            mounted.current = false;
            const current = inFlight.current;
            inFlight.current = undefined;
            current?.controller.abort("Component unmounted");
        };
    }, []);

    const execute = useCallback(async (...args: TArgs) => {
        if (inFlight.current) {
            console.warn(`Ignored entity ${operationType}: a request is already in progress. Call abort() before executing again.`);
            return statusRef.current;
        }

        const controller = new AbortController();
        const token = Symbol(`Entity ${operationType} request`);
        inFlight.current = { controller, token };
        updateStatus({ loading: true, operationType });

        try {
            const data = await request(controller.signal, ...args);
            if (controller.signal.aborted || inFlight.current?.token !== token) return;

            const newStatus: OperationStatus<T> = { data, operationType };
            updateStatus(newStatus);
            return newStatus;
        }
        catch (error: unknown) {
            if (controller.signal.aborted || inFlight.current?.token !== token) return;

            const errors = (error as { Errors?: DBStatus[] } | null | undefined)?.Errors;
            const newStatus: OperationStatus<T> = {
                error: Array.isArray(errors) && errors.length > 0
                    ? toDBStatusMicroMError(errors, operationType === 'add' ? 'add' : 'edit')
                    : toMicroMError(error && typeof error === 'object' ? error : new Error(String(error))),
                operationType
            };
            updateStatus(newStatus);
            return newStatus;
        }
        finally {
            if (inFlight.current?.token === token) {
                inFlight.current = undefined;
            }
        }
    }, [operationType, request, updateStatus]);

    const abort = useCallback(() => {
        const current = inFlight.current;
        if (!current) return;

        inFlight.current = undefined;
        updateStatus({ loading: false, operationType });
        current.controller.abort();
    }, [operationType, updateStatus]);

    return { execute, status, abort };
}
