import { useMantineTheme } from "@mantine/core";
import ExcelJS from 'exceljs';
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { DBStatusResult, OperationStatus, Value, ValuesObject, ValuesRecord } from "../../client";
import { EntityClientAction } from "../../Entity";
import { type EntityUIActionClosedCallback, useEntityUI } from "../Core";
import type { GridColumn, GridRow } from "../Grid";
import { legacySelection } from "../Grid/compatibility";
import type { GridSelectionHandler } from "../Grid/selection";
import { DataGridProps, DataGridStateProps } from "./DataGrid.types";
import { entitySelection, recordKeys } from "./selection";

export function useDataGrid(props: DataGridProps, stateProps: DataGridStateProps) {
    const {
        entity, parentKeys, viewName, modalFormSize,
        labels, saveFormBeforeAdd, parentFormAPI, allwaysRefreshOnEntityClose,
        onAddClick, onEditClick, onDeleteClick, onViewClick, onModalSaved,
        onDataRefresh, onActionExecuted, formMode, doubleClickAction, notExportableColumns, withModalFullscreenButton,
        initialHiddenColumns, enableEdit, enableView, initialSelectRowsToggle, entityProcName,
        addActionName, editActionName, deleteActionName, viewActionName
    } = props;

    const { setRefresh, setSearchText, executeViewState } = stateProps;

    // Keep a lazy source so updating the count or opening a single record never
    // requires resolving all entity keys after Select All.
    const selectionKeys = useRef<() => Iterable<ValuesObject>>(() => []);

    const [selectedRowsCount, setSelectedRowsCount] = useState(0);

    const [toggleSelectable, setToggleSelectable] = useState(initialSelectRowsToggle ?? false);

    const [isLoading, setIsLoading] = useState(false);

    const [sourceColumns, setSourceColumns] = useState<GridColumn<ValuesRecord>[]>();
    const [menu, setMenu] = useState<{ view: string | undefined, entity: typeof entity, hidden: Record<string, boolean> }>();
    const [rows, setRows] = useState<ValuesRecord[]>();

    const mappedClientActionNames = useMemo(() =>
        [addActionName, editActionName, deleteActionName, viewActionName].filter((actionName): actionName is string => Boolean(actionName)),
        [addActionName, deleteActionName, editActionName, viewActionName]
    );

    const internalRefresh = useCallback(() => {
        setRefresh((prev) => !prev);
    }, [setRefresh]);

    const handleRefresh = useCallback((search_text: string[] | undefined) => {
        setSearchText(search_text);
        setRefresh((prev) => !prev);
    }, [setRefresh, setSearchText]);

    const handleModalSaved = useCallback(async (new_status: OperationStatus<DBStatusResult | null>) => {
        if (!new_status.error && !new_status.loading && new_status.data && !allwaysRefreshOnEntityClose) internalRefresh();
        if (onModalSaved) await onModalSaved(new_status);
    }, [internalRefresh, onModalSaved, allwaysRefreshOnEntityClose]);

    const handleAlwaysRefreshOnClose = useCallback(async () => {
        if (allwaysRefreshOnEntityClose) await internalRefresh();
    }, [allwaysRefreshOnEntityClose, internalRefresh]);

    const UIAPI: ReturnType<typeof useEntityUI> = useEntityUI({
        entity, parentKeys, modalFormSize, parentFormAPI, saveFormBeforeAdd, onModalSaved: handleModalSaved, onModalClosed: handleAlwaysRefreshOnClose,
        onRecordsDeleted: internalRefresh, onActionRefreshOnClose: internalRefresh, labels,
        onAddClick, onEditClick, onDeleteClick, onViewClick, onActionExecuted, withModalFullscreenButton,
        entityProcName, onImportSuccess: internalRefresh
    });


    const view = entity && viewName ? entity.def.views[viewName] : undefined;

    // Resolve a view once for grids, maps, the column menu and modal copies.
    // A user toggle takes precedence over the initial or view-level visibility.
    const theme = useMantineTheme();
    const overrides: DataGridProps["columnsOverrides"] = useMemo(() => props.columnsOverrides ?? view?.gridColumnsOverrides?.(theme),
        [props.columnsOverrides, view, theme]);
    const columns: GridColumn<ValuesRecord>[] | undefined = useMemo(() => sourceColumns?.map(column => {
        const override = overrides?.[column.field];
        return {
            ...column, ...override, field: column.field,
            hidden: (menu?.view === viewName && menu?.entity === entity ? menu?.hidden[column.field] : undefined) ?? (initialHiddenColumns
                ? initialHiddenColumns.includes(Number(column.field)) : override?.hidden ?? false),
        };
    }), [sourceColumns, overrides, menu, viewName, entity, initialHiddenColumns]);
    const setColumns = useCallback((next: GridColumn<ValuesRecord>[]) => {
        setMenu({ view: viewName, entity, hidden: Object.fromEntries(next.map(c => [c.field, !!c.hidden])) });
    }, [viewName, entity]);

    const handleToggleSelectable = useCallback(() => {
        setToggleSelectable(prev => !prev);
    }, []);

    const handleSelection: GridSelectionHandler<ValuesRecord> = (selection, ordered) => {
        // Actions keep display order (marker order for maps). The public snapshot
        // stays in source order and resolves keys only when consumed.
        const keys = function* () {
            if (view && rows) for (const index of ordered()) yield recordKeys(view, rows[index]);
        };
        selectionKeys.current = keys;
        setSelectedRowsCount(selection.count);
        props.onSelectionSnapshot?.(entitySelection(view, selection));
        if (props.onSelectionChanged) {
            props.onSelectionChanged(legacySelection(rows ?? [], ordered(), columns ?? []), Array.from(keys()));
        }
    };

    const handleExecuteAction = useCallback(async (action: EntityClientAction, recordIndex?: number, element?: HTMLElement) => {
        const keys = Array.from(selectionKeys.current());
        await UIAPI.handleExecuteAction(action, keys, element);
    }, [UIAPI]);

    const handleExecuteMappedAction = useCallback(async (buttonName: string, actionName: string, element?: HTMLElement) => {
        if (!entity) {
            console.warn(`DataGrid ${buttonName}: cannot execute client action '${actionName}' because no entity is defined.`);
            return;
        }

        const action = entity.def.clientActions[actionName];
        if (!action) {
            console.warn(`DataGrid ${buttonName}: client action '${actionName}' was not found in entity '${entity.name}'.`);
            return;
        }

        await handleExecuteAction(action, undefined, element);
    }, [entity, handleExecuteAction]);

    const handleAddClick = useCallback(async (element?: HTMLElement, onClosed?: EntityUIActionClosedCallback) => {
        if (onAddClick) {
            await UIAPI.handleAddClick(element, onClosed);
            return;
        }

        if (addActionName) {
            await handleExecuteMappedAction('Add', addActionName, element);
            return;
        }

        await UIAPI.handleAddClick(element, onClosed);
    }, [UIAPI, addActionName, handleExecuteMappedAction, onAddClick]);

    const handleEditClick = useCallback(async (element?: HTMLElement, onClosed?: EntityUIActionClosedCallback) => {
        if (!onEditClick && editActionName) {
            await handleExecuteMappedAction('Edit', editActionName, element);
            return;
        }

        const first = selectionKeys.current()[Symbol.iterator]().next();
        if (!first.done) {
            await UIAPI.handleEditClick(first.value, element, onClosed);
        }
    }, [UIAPI, editActionName, handleExecuteMappedAction, onEditClick]);

    const handleViewClick = useCallback(async (element?: HTMLElement, onClosed?: EntityUIActionClosedCallback) => {
        if (!onViewClick && viewActionName) {
            await handleExecuteMappedAction('View', viewActionName, element);
            return;
        }

        const first = selectionKeys.current()[Symbol.iterator]().next();
        if (!first.done) {
            await UIAPI.handleViewClick(first.value, element, onClosed);
        }
    }, [UIAPI, handleExecuteMappedAction, onViewClick, viewActionName]);

    const handleDeleteClick = useCallback(async (element?: HTMLElement) => {
        if (!onDeleteClick && deleteActionName) {
            await handleExecuteMappedAction('Delete', deleteActionName, element);
            return;
        }

        await UIAPI.handleDeleteClick(Array.from(selectionKeys.current()), element);
    }, [UIAPI, deleteActionName, handleExecuteMappedAction, onDeleteClick]);

    const handleDefaultDoubleClick = useCallback(async () => {
        if (doubleClickAction === 'none' || doubleClickAction === undefined) return;

        const form_mode = formMode || parentFormAPI?.formMode;
        if (!form_mode) {
            console.warn('DataGrid double click: Form mode not defined or parent form api not set ');
            return
        }

        if (doubleClickAction === 'edit') {
            if ((form_mode === 'edit' || formMode === 'add') && enableEdit) {
                await handleEditClick();
                return;
            }
            if (form_mode === 'view' && enableView) {
                await handleViewClick();
                return;
            }
            return;
        } else if (doubleClickAction === 'view') {
            if (form_mode === 'view' && enableView) {
                await handleViewClick();
                return;
            }
        }

        //await handleEditClick();
    }, [doubleClickAction, formMode, handleEditClick, handleViewClick, parentFormAPI?.formMode, enableEdit, enableView]);


    const handleImportDataClick = useCallback(async () => {
        await UIAPI.handleImportDataClick();
    }, [UIAPI]);


    // MMC: this is special here for the Grid component as it uses columns and records
    const handleExport = useCallback(async () => {

        if (!rows?.length || !columns?.length) return;

        const currentDate = new Date();
        const filename = `export-${currentDate.getFullYear()}${(currentDate.getDate() + '').padStart(2, '0')}${(currentDate.getMonth() + 1 + '').padStart(2, '0')}_${(currentDate.getHours() + '').padStart(2, '0')}${(currentDate.getMinutes() + '').padStart(2, '0')}${(currentDate.getSeconds() + '').padStart(2, '0')}.xlsx`;

        const workbook = new ExcelJS.Workbook();
        const worksheet = workbook.addWorksheet('Data');

        // filter columns to exclude not exportable columns in notExportableColumns
        const exportableColumns = columns.filter((col, index) => {
            return !notExportableColumns?.includes(index);
        });

        // headers
        worksheet.addRow(exportableColumns.map(col => col.text));

        // Rows
        for (let r = 0; r < rows.length; r++) {
            const excel_row: Value[] = [];
            for (let c = 0; c < columns.length; c++) {
                if (notExportableColumns?.includes(c)) continue;

                excel_row[c] = rows[r][c];
            }
            worksheet.addRow(excel_row);
        }

        try {
            if (window.Blob && window.URL) {
                const buffer = await workbook.xlsx.writeBuffer();
                const blob = new Blob([buffer], {
                    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                });

                const link = document.createElement('a');
                link.href = URL.createObjectURL(blob);
                link.download = filename;
                link.click();
                URL.revokeObjectURL(link.href);
            }
        } catch (ex) {
            console.error("Your browser does not support exporting data.");
        }
    }, [columns, notExportableColumns, rows]);

    useEffect(() => {
        if (executeViewState.loading) {
            setIsLoading(true);
        } else if (executeViewState.error) {
            setIsLoading(false);
        } else if (!executeViewState.error && executeViewState.data?.length) {
            setSourceColumns(executeViewState.data[0].Header.map((columnText, index) => ({
                field: index.toString(),
                text: columnText,
                sqlType: executeViewState.data![0].typeInfo[index],
            })));
            setRows(executeViewState.data[0].records);
            setIsLoading(false);
            if (onDataRefresh) onDataRefresh(executeViewState);
        }
    }, [executeViewState, onDataRefresh]);


    return {
        handleSelection,
        handleDoubleClick: (target: GridRow<ValuesRecord>) => typeof doubleClickAction === "function"
            ? doubleClickAction(target) : handleDefaultDoubleClick(),
        handleDeleteClick,
        handleEditClick,
        handleAddClick,
        handleViewClick,
        handleToggleSelectable,
        handleRefresh,
        handleExecuteAction,
        handleExport,
        selectedRowsCount,
        showSelectCheckbox: toggleSelectable,
        UIAPI,
        columns,
        rows,
        isLoading,
        handleImportDataClick,
        setColumns,
        mappedClientActionNames,
        overrides,
    }
}
