import { Box, Card, Group, Select, SelectItem, Space, Text, useComponentDefaultProps } from "@mantine/core";
import { useEffect, useMemo, useRef, useState } from "react";
import { areValuesObjectsEqual } from "../../Entity";
import { AlertError, FakeProgressBar, getInitialSearchData, useExecuteView, useFirstVisible, useModal, useViewState } from "../../UI/Core";
import { getSelectedRowsLabel, getViewErrorMessage } from "../Core/dataViewLabels";
import { DataViewLimit, DataViewLimitData } from "../DataView/DataView.types";
import { GridControl } from "../Grid/Grid";
import { DataGridProps } from "./DataGrid.types";
import { DataGridActionsToolbar } from "./DataGridActionsToolbar";
import { DataGridColumnsMenu } from "./DataGridColumnsMenu";
import { DataGridToolbar } from "./DataGridToolbar";
import { getOverriddenActionLabels } from "./ToolBarFunctions";
import { useDataGrid } from "./useDatagrid";
import { useRetainedSearch } from "./useRetainedSearch";

export const DataGridDefaultProps: Partial<DataGridProps> = {
    search: [],
    limit: "10000",
    refreshOnInit: true,
    selectionMode: "multi",
    gridHeight: "auto",
    minGridHeight: "none",
    preserveSelection: true,
    autoSelectFirstRow: true,
    toolbarIconVariant: "light",
    actionsButtonVariant: "light",
    modalFormSize: "lg",
    enableAdd: true,
    enableEdit: true,
    enableDelete: true,
    enableExport: true,
    withBorder: true,
    autoSizeColumnsOnLoad: true,
    showActions: true,
    labels: {
        addLabel: "Add",
        editLabel: "Edit",
        deleteLabel: "Delete",
        viewLabel: "View",
        rowsReturnedLabel: "Rows returned:",
        selectedRowsLabel: "rows selected.",
        limitLabel: "Limit",
        rowsLabel: "rows",
        unlimitedLabel: "Unlimited",
        recordsLabel: "records",
        recordLabel: "record",
        AreYouSureLabel: "Are you sure?",
        YouWillDeleteLabel: "You will delete",
        warningLabel: "Warning",
        YouMustSelectOneOrMoreRecordsToDelete: "You must select one or more records to delete",
        closeLabel: "Close",
        YouMustSelectOneOrMoreRecordsToExecuteAction: "You must select one or more records to execute this action",
        YouMustSelectAtLeast: "You must select at least",
        YouMustSelectBetween: "You must select between",
        YouMustSelect: "You must select",
        YouMustSelectMaximum: "You must select a maximum of",
    },
    renderOnlyWhenVisible: true,
    filtersFormSize: "md",
    showToolbar: true,
    showActionsToolbar: true,
    doubleClickAction: "edit",
    showColumnsConfigMenu: true,
    withModalFullscreenButton: true,
    showSelectRowsButton: true,
    initialSelectRowsToggle: false,
    splitSearchTerms: true,
    showOpenInModalButton: true
}

export function DataGrid(props: DataGridProps) {
    props = useComponentDefaultProps('DataGrid', DataGridDefaultProps, props);

    const ownProps = props;

    const { executeRetainedSearch, ...retainedSearchProps } = useRetainedSearch({
        retainSearch: props.retainSearch,
        search: props.search,
        onSearch: props.onSearch,
        onSearchTextChange: props.onSearchTextChange,
    });

    props = { ...props, ...retainedSearchProps };

    const {
        entity, selectionMode, gridHeight, preserveSelection, autoSelectFirstRow, autoFocus, toolbarIconVariant, actionsButtonVariant,
        enableAdd, enableEdit, enableDelete, enableView, enableExport, columnBorders, autoSizeColumnsOnLoad, rowBorders, withBorder,
        labels, toolbarSize, viewName, showActions, renderOnlyWhenVisible, filtersFormSize, parentKeys, search,
        limit, parentFormAPI, showToolbar, showActionsToolbar, enableImport, setInitialFiltersFromColumns, visibleFilters, formMode,
        showColumnsConfigMenu, showSelectRowsButton, maxSearchTerms, minGridHeight, refreshOnInit, onSearch, onSearchTextChange,
        addActionName, editActionName, deleteActionName, viewActionName, splitSearchTerms, filterValues, showFiltersButton, showAppliedFilters,
        showOpenInModalButton
    } = props;

    const modals = useModal();

    const visibilityDivRef = useRef<HTMLDivElement>(null);
    const isFirstVisible = useFirstVisible(visibilityDivRef);

    const [searchData, setSearchData] = useState<SelectItem[]>(getInitialSearchData(search) ?? []);

    const viewState = useViewState(search, limit);

    const [executeViewEnabled, setExecuteViewEnabled] = useState(refreshOnInit !== false || executeRetainedSearch);
    const [initialParentKeys] = useState(parentKeys);

    useEffect(() => {
        if (executeViewEnabled) return;
        if (!executeRetainedSearch && areValuesObjectsEqual(initialParentKeys, parentKeys)) return;

        // eslint-disable-next-line react-hooks/set-state-in-effect
        setExecuteViewEnabled(true);
    }, [executeRetainedSearch, executeViewEnabled, initialParentKeys, parentKeys]);

    const executeViewState = useExecuteView(entity, parentKeys, viewName, viewState.searchText, viewState.limitRows, viewState.refresh, filterValues ?? viewState.filterValues, executeViewEnabled);

    const dataGridAPI = useDataGrid(props, { executeViewState, setRefresh: viewState.setRefresh, setSearchText: viewState.setSearchText });

    const handleToolbarRefresh = (searchText: string[] | undefined) => {
        setExecuteViewEnabled(true);
        onSearch?.(searchText);
        dataGridAPI.handleRefresh(searchText);
    };

    const { isLoading, rows, columns, setColumns } = dataGridAPI;

    const handleOpenInModal = () => {
        const externalFilters = filterValues ?? viewState.filterValues;

        void modals.open({
            content:
                <Card h="calc(100dvh - 6rem)" withBorder>
                    <DataGrid
                        {...ownProps}
                        search={viewState.searchText}
                        limit={viewState.limitRows as DataViewLimit}
                        filterValues={externalFilters}
                        showFiltersButton={externalFilters ? false : showFiltersButton}
                        initialHiddenColumns={columns?.flatMap((column, index) => column.hidden ? [index] : [])}
                        initialSelectRowsToggle={dataGridAPI.showSelectCheckbox}
                        refreshOnInit={executeViewEnabled}
                        gridHeight="flex-grow"
                        showOpenInModalButton={false}
                        autoFocus
                    />
                </Card>,
            modalProps: { size: 'fullscreen', title: entity?.Title },
            onClosed: () => viewState.setRefresh(prev => !prev),
        });
    };

    const [openColumnsConfigMenu, setOpenColumnsConfigMenu] = useState(false);

    const ConfigMenuDropDown = useMemo(() => (
        <DataGridColumnsMenu
            setOpened={setOpenColumnsConfigMenu}
            columns={columns}
            setColumns={setColumns}
        />
    ), [columns, setColumns]);

    const effectiveMinGridHeight = useMemo(() => {
        if (!minGridHeight || minGridHeight === 'none') return undefined;
        switch (minGridHeight) {
            case 'xs': return '20vh';
            case 'sm': return '30vh';
            case 'md': return '40vh';
            case 'lg': return '50vh';
            case 'xl': return '60vh';
        }
    }, [minGridHeight]);


    const sectionStyle: React.CSSProperties = {
        height: gridHeight === 'flex-grow' ? 'calc(100% - 2rem)' : undefined,
        display: gridHeight === 'flex-grow' ? 'flex' : undefined,
        flexDirection: gridHeight === 'flex-grow' ? 'column' : undefined,
        minHeight: effectiveMinGridHeight
    }

    const overriddenLabels = getOverriddenActionLabels(labels!, entity?.def.clientActions ?? {}, {
        addActionName,
        editActionName,
        deleteActionName,
        viewActionName,
    });

    return (
        <>
            {renderOnlyWhenVisible && isFirstVisible === false ?
                <div ref={visibilityDivRef} style={{ height: props.gridHeight }}></div>
                :
                <section style={sectionStyle}>
                    {showToolbar &&
                        <DataGridToolbar
                            {...labels!}

                            enableExport={enableExport}
                            onExportClick={dataGridAPI.handleExport}

                            onRefreshClick={handleToolbarRefresh}
                            onSearchTextChange={onSearchTextChange}
                            onCheckboxToggle={dataGridAPI.handleToggleSelectable}
                            autoFocus={autoFocus}
                            toolbarIconVariant={toolbarIconVariant}
                            size={toolbarSize}

                            searchText={viewState.searchText}
                            setSearchText={viewState.setSearchText}
                            searchData={searchData}
                            setSearchData={setSearchData}

                            maxSearchTerms={maxSearchTerms}
                            splitSearchTerms={splitSearchTerms}

                            client={entity?.API.client}

                            FiltersEntity={(entity && viewName) ? entity?.def.views[viewName].FiltersEntity : undefined}

                            filterValues={viewState.filterValues}
                            setFilterValues={viewState.setFilterValues}

                            filtersDescription={viewState.filtersDescription}
                            setFiltersDescription={viewState.setFiltersDescription}

                            filtersFormSize={filtersFormSize!}
                            onImportClick={dataGridAPI.handleImportDataClick}
                            enableImport={enableImport}

                            visibleFilters={visibleFilters}
                            initialColumnFilters={setInitialFiltersFromColumns && entity ? entity.def.columns : undefined}

                            showColumnsConfig={showColumnsConfigMenu}
                            configMenuOpened={openColumnsConfigMenu}
                            setConfigMenuOpened={setOpenColumnsConfigMenu}
                            configMenuDropdown={ConfigMenuDropDown}

                            showSelectRowsButton={showSelectRowsButton}
                            showFiltersButton={showFiltersButton}
                            showAppliedFilters={showAppliedFilters}

                            onOpenInModalClick={showOpenInModalButton ? handleOpenInModal : undefined}
                        />
                    }
                    {showActionsToolbar &&
                        <>
                            <Space h="xs" />
                            <DataGridActionsToolbar
                                {...overriddenLabels}
                                size={toolbarSize}
                                viewName={viewName}

                                onAddClick={dataGridAPI.handleAddClick}
                                onEditClick={dataGridAPI.handleEditClick}
                                onDeleteClick={dataGridAPI.handleDeleteClick}
                                onViewClick={dataGridAPI.handleViewClick}

                                enableAdd={enableAdd}
                                enableEdit={enableEdit}
                                enableDelete={enableDelete}
                                enableView={enableView}

                                actionsButtonVariant={actionsButtonVariant}
                                clientActions={entity?.def.clientActions ?? {}}
                                excludedClientActionNames={dataGridAPI.mappedClientActionNames}
                                handleExecuteAction={dataGridAPI.handleExecuteAction}
                                showActions={showActions}

                                parentFormMode={formMode || parentFormAPI?.formMode}

                            />
                        </>
                    }
                    <Box pos={"relative"} mt="sm" mb="sm" style={{
                        flex: gridHeight === 'flex-grow' ? '1 1 0' : undefined,
                        minHeight: gridHeight === 'flex-grow' ? 0 : undefined,
                    }}>
                        {isLoading &&
                            <FakeProgressBar pos={"absolute"} style={{ top: 0, width: "100%", zIndex: 999 }} size="xs" />
                        }
                        {!isLoading && executeViewState.error &&
                            <AlertError mb="xs">Error: {getViewErrorMessage(executeViewState.error, labels?.fetchErrorLabel)}</AlertError>
                        }
                        <GridControl
                            columns={columns}
                            rows={rows}
                            onDoubleClick={dataGridAPI.handleDoubleClick}
                            gridHeight={gridHeight === 'auto' ? effectiveMinGridHeight : gridHeight}
                            preserveSelection={preserveSelection}
                            onGridSelection={dataGridAPI.handleSelection}
                            showSelectCheckbox={dataGridAPI.showSelectCheckbox}
                            autoSelectFirstRow={autoSelectFirstRow}
                            selectionMode={selectionMode}
                            emptyArea={props.emptyArea}
                            columnBorders={columnBorders}
                            autoSizeColumnsOnLoad={autoSizeColumnsOnLoad}
                            autoSizeMax={props.autoSizeMax}
                            autoSizeSampleRows={props.autoSizeSampleRows}
                            rowBorders={rowBorders}
                            withBorder={withBorder}
                            gridTheme={props.gridTheme}
                            currentCellIndicator={props.currentCellIndicator}
                            currentRowIndicator={props.currentRowIndicator}
                            compact={props.compact}
                            striped={props.striped}
                            highlightOnHover={props.highlightOnHover}
                            styles={props.styles}
                            classNames={props.classNames}
                            minRowHeight={props.minRowHeight}
                            timeZoneOffset={entity?.API.client.TIMEZONE_OFFSET}
                        />
                    </Box>
                    {showToolbar &&
                        <Group>
                            {executeViewState && !executeViewState.error &&
                                <>
                                    <Text fz="sm">{labels?.limitLabel}</Text>
                                    <Select size="xs" sx={{ maxWidth: '7rem' }}
                                        data={DataViewLimitData(labels!.rowsLabel, labels!.unlimitedLabel)}
                                        value={viewState.limitRows}
                                        onChange={viewState.setLimitRows}
                                    />
                                </>
                            }
                            {rows &&
                                <Text fz="xs" c="dimmed">{labels?.rowsReturnedLabel} {rows.length}{dataGridAPI.selectedRowsCount ? <>, {dataGridAPI.selectedRowsCount} {getSelectedRowsLabel(dataGridAPI.selectedRowsCount, labels)}</> : ""}</Text>
                            }
                        </Group>
                    }
                </section>
            }
        </>
    );
}
