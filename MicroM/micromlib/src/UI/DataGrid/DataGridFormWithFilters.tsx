import { Card, CardProps, Stack, useComponentDefaultProps } from "@mantine/core";
import { ComponentType } from "react";
import { Entity, EntityDefinition } from "../../Entity";
import { FiltersAccordion, FiltersAccordionProps } from "../Filters/FiltersAccordion";
import { useViewFilters } from "../Filters/useViewFilters";
import { FilterActionMode } from "../Filters/viewFiltersFunctions";
import { DataGrid } from "./DataGrid";
import { DataGridProps } from "./DataGrid.types";

export interface DataGridFormWithFiltersProps extends DataGridProps {
    filtersEntity?: Entity<EntityDefinition>,
    filterActionMode?: FilterActionMode,
    filtersAccordionProps?: Omit<FiltersAccordionProps, 'children' | 'appliedFiltersCount'>,
    DataGridContainer?: ComponentType<CardProps>,
    dataGridContainerProps?: Omit<CardProps, 'children'>,
}

export const DataGridFormWithFiltersDefaultProps: Partial<DataGridFormWithFiltersProps> = {
    filterActionMode: 'ApplyButton',
    DataGridContainer: Card,
    dataGridContainerProps: { h: '100%', mih: '15rem' },
}

export function DataGridFormWithFilters(props: DataGridFormWithFiltersProps) {
    const {
        filtersEntity, filterActionMode, filtersAccordionProps, DataGridContainer, dataGridContainerProps,
        visibleFilters, showFiltersButton, showAppliedFilters, ...gridProps
    } = useComponentDefaultProps('DataGridFormWithFilters', DataGridFormWithFiltersDefaultProps, props);

    const { filterValues, appliedFiltersCount, filtersForm } = useViewFilters(filtersEntity, visibleFilters, filterActionMode);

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
