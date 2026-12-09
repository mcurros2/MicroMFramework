import { MantineNumberSize } from "@mantine/core";
import { DataResult, OperationStatus, ValuesObject, ValuesRecord } from "../../client";
import { ActionIconVariant, ButtonVariant, EntityUILabels, FormMode, UseEntityUIProps } from "../Core";
import { DataViewLimit, DataViewSearchCallback } from "../DataView/DataView.types";
import { GridAppearance, GridColumnsOverrides, GridRow, GridSelection, GridSelectionMode, GridSelectionSnapshot } from "../Grid";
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

export interface DataGridSelectionSnapshot extends GridSelectionSnapshot<ValuesRecord> {
    /** Resolve simple and compound entity keys on demand, in source order. */
    keys(): Iterable<ValuesObject>;
}

export interface DataGridProps extends UseEntityUIProps, GridAppearance {
    viewName?: string,
    search?: string[],
    retainSearch?: string,
    limit?: DataViewLimit,
    refreshOnInit?: boolean,
    selectionMode?: GridSelectionMode,
    minRowHeight?: number,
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
    autoSizeColumnsOnLoad?: boolean,
    labels?: DataGridLabels,
    columnsOverrides?: GridColumnsOverrides<ValuesRecord>,
    renderOnlyWhenVisible?: boolean,

    showToolbar?: boolean,
    showActionsToolbar?: boolean,
    enableImport?: boolean,
    entityProcName?: string,

    gridHeight?: string | number | 'auto' | 'flex-grow',
    minGridHeight?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'none',

    autoSelectFirstRow?: boolean,
    onSelectionSnapshot?: (selection: DataGridSelectionSnapshot) => void,
    /** @deprecated Materializes all selected records and keys. Prefer onSelectionSnapshot. */
    onSelectionChanged?: DataGridSelectionChangedCallback,
    doubleClickAction?: 'edit' | 'view' | 'none' | ((target: GridRow<ValuesRecord>) => void),
    formMode?: FormMode,

    notExportableColumns?: number[],

    showColumnsConfigMenu?: boolean,
    initialHiddenColumns?: number[],

    showSelectRowsButton?: boolean,
    initialSelectRowsToggle?: boolean,

    showOpenInModalButton?: boolean
}

export type DataGridSelectionKeys = ValuesObject[]

