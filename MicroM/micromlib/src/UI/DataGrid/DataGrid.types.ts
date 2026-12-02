import { MantineNumberSize } from "@mantine/core";
import { DataResult, OperationStatus, ValuesObject } from "../../client";
import { ActionIconVariant, ButtonVariant, EntityUILabels, FormMode, UseEntityUIProps } from "../Core";
import { DataViewLimit, DataViewSearchCallback } from "../DataView/DataView.types";
import { GridColumnsOverrides, GridRecord, GridSelection, GridSelectionMode } from "../Grid";
import { DataGridToolbarSizes } from "./DataGridToolbar";

export interface DataGridStateProps {
    setRefresh: React.Dispatch<React.SetStateAction<boolean>>,
    setSearchText: React.Dispatch<React.SetStateAction<string[] | undefined>>,
    executeViewState: OperationStatus<DataResult[]>
}

export interface DataGridLabels extends EntityUILabels {
    rowsReturnedLabel: string,
    selectedRowsLabel: string,
    selectedRowLabel?: string,
    fetchErrorLabel?: string,
    limitLabel: string,
    rowsLabel: string,
    unlimitedLabel: string,
}

export type DataGridSelectionChangedCallback = (selection: GridSelection, keys: DataGridSelectionKeys) => void

export interface DataGridProps extends UseEntityUIProps {
    viewName?: string,
    search?: string[],
    retainSearch?: string,
    limit?: DataViewLimit,
    refreshOnInit?: boolean,
    selectionMode: GridSelectionMode,
    preserveSelection?: boolean,
    autoFocus?: boolean,
    onDataRefresh?: (result: OperationStatus<DataResult[]>) => void,
    onSearch?: DataViewSearchCallback,
    onSearchTextChange?: DataViewSearchCallback,
    allwaysRefreshOnEntityClose?: boolean,

    // toolbar
    toolbarIconVariant?: ActionIconVariant,
    actionsButtonVariant?: ButtonVariant,
    toolbarSize?: DataGridToolbarSizes,
    enableAdd?: boolean,
    enableEdit?: boolean,
    enableDelete?: boolean,
    enableView?: boolean,
    addActionName?: string,
    editActionName?: string,
    deleteActionName?: string,
    viewActionName?: string,
    enableExport?: boolean,
    filtersFormSize?: MantineNumberSize,
    showActions?: boolean,
    setInitialFiltersFromColumns?: boolean,
    visibleFilters?: string[],
    /** Filter values set from outside (i.e. a FiltersPanel). They take precedence over the toolbar filters */
    filterValues?: ValuesObject,
    showFiltersButton?: boolean,
    showAppliedFilters?: boolean,
    maxSearchTerms?: number,

    splitSearchTerms?: boolean,

    // grid
    columnBorders?: boolean,
    rowBorders?: boolean,
    withBorder?: boolean,
    autoSizeColumnsOnLoad?: boolean,
    labels?: DataGridLabels,
    columnsOverrides?: GridColumnsOverrides,
    renderOnlyWhenVisible?: boolean,

    showToolbar?: boolean,
    showActionsToolbar?: boolean,
    enableImport?: boolean,
    entityProcName?: string,

    gridHeight?: string | number | 'auto' | 'flex-grow',
    minGridHeight?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'none',

    autoSelectFirstRow?: boolean,
    onSelectionChanged?: DataGridSelectionChangedCallback,
    doubleClickAction?: 'edit' | 'view' | 'none' | ((record: GridRecord) => void),
    formMode?: FormMode,

    notExportableColumns?: number[],

    showColumnsConfigMenu?: boolean,
    initialHiddenColumns?: number[],

    showSelectRowsButton?: boolean,
    initialSelectRowsToggle?: boolean,

    showOpenInModalButton?: boolean
}

export type DataGridSelectionKeys = ValuesObject[]

