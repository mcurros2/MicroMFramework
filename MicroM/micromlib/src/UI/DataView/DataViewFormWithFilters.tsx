import { Card, CardProps, Stack, useComponentDefaultProps } from "@mantine/core";
import { ComponentType } from "react";
import { Entity, EntityDefinition } from "../../Entity";
import { ApplyFiltersDefaultLabel } from "../AutoFiltersForm";
import { FiltersAccordion, FiltersAccordionProps } from "../Filters/FiltersAccordion";
import { useViewFilters } from "../Filters/useViewFilters";
import { FilterActionMode } from "../Filters/viewFiltersFunctions";
import { DataView } from "./DataView";
import { DataViewProps } from "./DataView.types";

export interface DataViewFiltersProps {
    filterActionMode?: FilterActionMode,
    applyFiltersLabel?: string,
    showClearFilters?: boolean,
    clearFiltersLabel?: string,
    filtersAccordionProps?: Omit<FiltersAccordionProps, 'children' | 'appliedFiltersCount'>,
    DataViewContainer?: ComponentType<CardProps>,
    dataViewContainerProps?: Omit<CardProps, 'children'>
}

export interface DataViewFormWithFiltersProps extends DataViewProps, DataViewFiltersProps {
    filtersEntity?: Entity<EntityDefinition>,
}

export const DataViewFormWithFiltersDefaultProps: Partial<DataViewFormWithFiltersProps> = {
    filterActionMode: 'ApplyButton',
    applyFiltersLabel: ApplyFiltersDefaultLabel,
    clearFiltersLabel: 'Clear Filters',
    DataViewContainer: Card,
    dataViewContainerProps: { h: '100%', mih: '15rem' },
    showOpenInModalButton: false
}

export function DataViewFormWithFilters(props: DataViewFormWithFiltersProps) {
    const {
        filtersEntity, filterActionMode, applyFiltersLabel, showClearFilters, clearFiltersLabel, filtersAccordionProps, DataViewContainer, dataViewContainerProps,
        visibleFilters, showFiltersButton, showAppliedFilters, ...viewProps
    } = useComponentDefaultProps('DataViewFormWithFilters', DataViewFormWithFiltersDefaultProps, props);

    const { filterValues, appliedFiltersCount, filtersForm } = useViewFilters({ filtersEntity, visibleFilters, filterActionMode, applyFiltersLabel, showClearFilters, clearFiltersLabel });

    return (
        <Stack h="100%" spacing="sm">
            {filtersEntity &&
                <FiltersAccordion {...filtersAccordionProps} appliedFiltersCount={appliedFiltersCount}>
                    {filtersForm}
                </FiltersAccordion>
            }
            {DataViewContainer &&
                <DataViewContainer {...dataViewContainerProps}>
                    <DataView
                        {...viewProps}
                        visibleFilters={visibleFilters}
                        filterValues={filterValues}
                        showFiltersButton={filtersEntity ? false : showFiltersButton}
                        showAppliedFilters={filtersEntity ? false : showAppliedFilters}
                    />
                </DataViewContainer>
            }
        </Stack>
    );
}
