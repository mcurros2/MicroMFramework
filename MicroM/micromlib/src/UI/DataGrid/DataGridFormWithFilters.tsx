import { Card, CardProps, Stack, useComponentDefaultProps } from "@mantine/core";
import { ComponentType } from "react";
import { Entity, EntityDefinition } from "../../Entity";
import { ApplyFiltersDefaultLabel } from "../AutoFiltersForm";
import { FiltersAccordion, FiltersAccordionProps } from "../Filters/FiltersAccordion";
import { useViewFilters } from "../Filters/useViewFilters";
import { FilterActionMode } from "../Filters/viewFiltersFunctions";
import { DataGrid } from "./DataGrid";
import { DataGridProps } from "./DataGrid.types";

export interface DataGridFiltersProps {
    filterActionMode?: FilterActionMode,
    applyFiltersLabel?: string,
    showClearFilters?: boolean,
    clearFiltersLabel?: string,
    filtersAccordionProps?: Omit<FiltersAccordionProps, 'children' | 'appliedFiltersCount'>,
    DataGridContainer?: ComponentType<CardProps>,
    dataGridContainerProps?: Omit<CardProps, 'children'>,
}

export interface DataGridFormWithFiltersProps extends DataGridProps, DataGridFiltersProps {
    filtersEntity?: Entity<EntityDefinition>,
}

export const DataGridFormWithFiltersDefaultProps: Partial<DataGridFormWithFiltersProps> = {
    filterActionMode: 'ApplyButton',
    applyFiltersLabel: ApplyFiltersDefaultLabel,
    clearFiltersLabel: 'Clear Filters',
    DataGridContainer: Card,
    dataGridContainerProps: { h: '100%', mih: '15rem' },
    showOpenInModalButton: false
}

export function DataGridFormWithFilters(props: DataGridFormWithFiltersProps) {
    const {
        filtersEntity, filterActionMode, applyFiltersLabel, showClearFilters, clearFiltersLabel, filtersAccordionProps, DataGridContainer, dataGridContainerProps,
        visibleFilters, showFiltersButton, showAppliedFilters, ...gridProps
    } = useComponentDefaultProps('DataGridFormWithFilters', DataGridFormWithFiltersDefaultProps, props);

    const { filterValues, appliedFiltersCount, filtersForm } = useViewFilters({ filtersEntity, visibleFilters, filterActionMode, applyFiltersLabel, showClearFilters, clearFiltersLabel });

    return (
        <Stack h="100%" spacing="sm">
            {filtersEntity &&
                <FiltersAccordion {...filtersAccordionProps} appliedFiltersCount={appliedFiltersCount}>
                    {filtersForm}
                </FiltersAccordion>
            }
            {DataGridContainer &&
                <DataGridContainer {...dataGridContainerProps}>
                    <DataGrid
                        {...gridProps}
                        visibleFilters={visibleFilters}
                        filterValues={filterValues}
                        showFiltersButton={filtersEntity ? false : showFiltersButton}
                        showAppliedFilters={filtersEntity ? false : showAppliedFilters}
                    />
                </DataGridContainer>
            }
        </Stack>
    );
}
