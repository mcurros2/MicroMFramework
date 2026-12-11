import { Box, Group, Select, Text, useComponentDefaultProps } from "@mantine/core";
import { useRef } from "react";
import { DataResult, OperationStatus, type ValuesRecord } from "../../client";
import { AlertError, FakeProgressBar, FormMode, useFirstVisible, useViewState } from "../Core";
import { DataGridDefaultProps, DataGridProps } from "../DataGrid";
import { DataGridActionsToolbar } from "../DataGrid/DataGridActionsToolbar";
import { getOverriddenActionLabels } from "../DataGrid/ToolBarFunctions";
import { useDataGrid } from "../DataGrid/useDatagrid";
import { DataViewLimitData } from "../DataView";
import { GridControl } from "../Grid/Grid";
import type { GridSelectionHandler } from "../Grid/selection";


export interface DataMapGridProps extends DataGridProps {
    dataGridAPI: ReturnType<typeof useDataGrid>,
    executeViewState: OperationStatus<DataResult[]>,
    viewState: ReturnType<typeof useViewState>,
    selectedIndices: readonly number[],
    onGridSelection: GridSelectionHandler<ValuesRecord>,
    formMode?: FormMode
}

export const DataMapGridDefaultProps: Partial<DataMapGridProps> = DataGridDefaultProps;

export function DataMapGrid(props: DataMapGridProps) {
    const {
        labels, toolbarSize, viewName, preserveSelection, autoSelectFirstRow, selectionMode, emptyArea, columnBorders, autoSizeColumnsOnLoad, autoSizeMax, autoSizeSampleRows, rowBorders, withBorder,
        selectedIndices, onGridSelection, gridTheme, compact, striped, highlightOnHover, currentCellIndicator, currentRowIndicator,
        enableAdd, enableDelete, enableEdit, enableView,
        actionsButtonVariant, showActions, entity,
        renderOnlyWhenVisible, gridHeight,
        executeViewState, dataGridAPI, viewState, formMode,
        addActionName, editActionName, deleteActionName, viewActionName,
    } = useComponentDefaultProps('DataMapGrid', DataMapGridDefaultProps, props);

    const visibilityDivRef = useRef<HTMLDivElement>(null);
    const isFirstVisible = useFirstVisible(visibilityDivRef);

    const { columns, rows, isLoading } = dataGridAPI;

    const overriddenLabels = getOverriddenActionLabels(labels!, entity?.def.clientActions ?? {}, {
        addActionName,
        editActionName,
        deleteActionName,
        viewActionName,
    });

    return (
        <>
            {renderOnlyWhenVisible && isFirstVisible === false ?
                <div ref={visibilityDivRef} style={{ height: gridHeight }}></div>
                :
                <section>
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

                        parentFormMode={formMode}

                    />
                    <Box pos={"relative"} mt="sm" mb="sm" >
                        {(isLoading || executeViewState.loading) &&
                            <FakeProgressBar pos={"absolute"} style={{ top: 0, width: "100%" }} size="xs" />
                        }
                        {!isLoading && !executeViewState.loading && executeViewState.error &&
                            <AlertError mb="xs">Error: {executeViewState.error.status} {executeViewState.error.message} {executeViewState.error.statusMessage}</AlertError>
                        }
                        <GridControl
                            styles={props.styles} classNames={props.classNames} minRowHeight={props.minRowHeight}
                            gridTheme={gridTheme} compact={compact} striped={striped} highlightOnHover={highlightOnHover}
                            currentCellIndicator={currentCellIndicator} currentRowIndicator={currentRowIndicator}
                            columns={columns}
                            rows={rows}
                            onDoubleClick={dataGridAPI.handleDoubleClick}
                            gridHeight={gridHeight === 'auto' ? '50vh' : gridHeight}
                            preserveSelection={preserveSelection}
                            onGridSelection={onGridSelection}
                            showSelectCheckbox={dataGridAPI.showSelectCheckbox}
                            autoSelectFirstRow={autoSelectFirstRow}
                            selectionMode={selectionMode}
                            emptyArea={emptyArea}
                            columnBorders={columnBorders}
                            autoSizeColumnsOnLoad={autoSizeColumnsOnLoad}
                            autoSizeMax={autoSizeMax}
                            autoSizeSampleRows={autoSizeSampleRows}
                            rowBorders={rowBorders}
                            withBorder={withBorder}
                            selectedIndices={selectedIndices}
                            timeZoneOffset={entity?.API.client.TIMEZONE_OFFSET}
                        />
                    </Box>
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
                            <Text fz="xs" c="dimmed">{labels?.rowsReturnedLabel} {rows.length}{dataGridAPI.selectedRowsCount ? <>, {dataGridAPI.selectedRowsCount} {labels?.selectedRowsLabel}</> : ""}</Text>
                        }
                    </Group>
                </section>
            }
        </>
    );
}
