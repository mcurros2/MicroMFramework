import { Card, CardProps, Stack, useComponentDefaultProps } from "@mantine/core";
import { ComponentType } from "react";
import { Entity, EntityDefinition } from "../../Entity";
import { FiltersAccordion, FiltersAccordionProps } from "../Filters/FiltersAccordion";
import { useViewFilters } from "../Filters/useViewFilters";
import { FilterActionMode } from "../Filters/viewFiltersFunctions";
import { DataView } from "./DataView";
import { DataViewProps } from "./DataView.types";

export interface DataViewFormWithFiltersProps extends DataViewProps {
    filtersEntity?: Entity<EntityDefinition>,
    filterActionMode?: FilterActionMode,
    filtersAccordionProps?: Omit<FiltersAccordionProps, 'children' | 'appliedFiltersCount'>,
    DataViewContainer?: ComponentType<CardProps>,
    dataViewContainerProps?: Omit<CardProps, 'children'>,
}

export const DataViewFormWithFiltersDefaultProps: Partial<DataViewFormWithFiltersProps> = {
    filterActionMode: 'ApplyButton',
    DataViewContainer: Card,
    dataViewContainerProps: { h: '100%', mih: '15rem' },
}

export function DataViewFormWithFilters(props: DataViewFormWithFiltersProps) {
    const {
        filtersEntity, filterActionMode, filtersAccordionProps, DataViewContainer, dataViewContainerProps,
        visibleFilters, showFiltersButton, showAppliedFilters, ...viewProps
    } = useComponentDefaultProps('DataViewFormWithFilters', DataViewFormWithFiltersDefaultProps, props);

    const { filterValues, appliedFiltersCount, filtersForm } = useViewFilters(filtersEntity, visibleFilters, filterActionMode);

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
