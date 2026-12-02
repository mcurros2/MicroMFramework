import { MantineNumberSize, SelectItem } from "@mantine/core";
import { ComponentType, CSSProperties, PropsWithChildren } from "react";
import { DataResult, OperationStatus, ValuesObject } from "../../client";
import { ActionIconVariant, ButtonVariant, EntityUILabels, FormMode, UseEntityUIProps } from "../Core";
import { DataGridToolbarSizes } from "../DataGrid";
import { EntityCardProps } from "../EntityCard/EntityCard";
import { DataViewCardContainerProps } from "./DataViewCardContainer";

export type DataViewLimit = '50' | '100' | '500' | '1000' | '10000' | '0';

export const DataViewLimitData = (rowsLabel: string, unlimitedLabel: string) => {
    return [
        { value: "50", label: `50 ${rowsLabel}` },
        { value: "100", label: `100 ${rowsLabel}` },
        { value: "500", label: `500 ${rowsLabel}` },
        { value: "1000", label: `1000 ${rowsLabel}` },
        { value: "10000", label: `10000 ${rowsLabel}` },
        { value: "0", label: unlimitedLabel },
    ] as SelectItem[]
}

export type DataViewSelection = number[];

export interface DataViewRecord<T extends ValuesObject> {
    keys: ValuesObject,
    data: T
}

export type DataViewSelectionChangedCallback = (selection: DataViewSelection, keys: ValuesObject[]) => void;
export type DataViewSelectionChangedHandler = (selection: DataViewSelection) => void;
export type DataViewSearchCallback = (search: string[] | undefined) => void;

export type DataViewSelectionMode = 'single' | 'multi';

export interface DataViewLabels extends EntityUILabels {
    rowsReturnedLabel: string,
    selectedRowsLabel: string,
    selectedRowLabel?: string,
    fetchErrorLabel?: string,
    limitLabel: string,
    rowsLabel: string,
    unlimitedLabel: string,
    resultLimitLabel: string,
    loadMoreLabel: string,
    fetchingDataLabel: string,
    noRecordsFoundLabel: string,
}

export interface DataViewProps extends Omit<UseEntityUIProps, 'labels'> {
    viewName: string,
    search?: string[],
    retainSearch?: string,
    limit?: DataViewLimit,
    refreshOnInit?: boolean,
    selectionMode: DataViewSelectionMode,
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
    /** Entity client action registry key used when onAddClick is not defined. */
    addActionName?: string,
    /** Entity client action registry key used when onEditClick is not defined. */
    editActionName?: string,
    /** Entity client action registry key used when onDeleteClick is not defined. */
    deleteActionName?: string,
    /** Entity client action registry key used when onViewClick is not defined. */
    viewActionName?: string,
    enableExport?: boolean,
    filtersFormSize?: MantineNumberSize,
    setInitialFiltersFromColumns?: boolean,
    visibleFilters?: string[],
    /** Filter values set from outside (i.e. a FiltersPanel). They take precedence over the toolbar filters */
    filterValues?: ValuesObject,

    showAppliedFilters?: boolean,
    showRefreshButton?: boolean,
    showFiltersButton?: boolean,
    showSearchInput?: boolean,
    showSelectRowsButton?: boolean,
    showOpenInModalButton?: boolean,

    searchPlaceholder?: string,
    /** When true, the typed text is split into one search term per word. Text between double quotes is kept as a single term */
    splitSearchTerms?: boolean,
    hideCheckboxToggle?: boolean,
    showActions?: boolean,
    showToolbar?: boolean,

    showDeleteOnlyWhenMultiselect?: boolean,

    // Cards

    CardContainer?: ComponentType<DataViewCardContainerProps>,
    CardRowAlign?: CSSProperties['alignItems'],
    cardHrefRootURL?: string
    cardHrefTarget?: string
    Card: ComponentType<EntityCardProps<ValuesObject>>,
    onSelectionChanged?: DataViewSelectionChangedCallback,
    notExportableColumns?: number[],
    labels?: DataViewLabels,
    itemsPerPage?: number,

    convertResultToLocaleString?: boolean
    formMode?: FormMode,

    // Rows container
    RowsContainer?: ComponentType<PropsWithChildren>,
    RowsContainerProps?: PropsWithChildren,

    maxSearchTerms?: number,
}

