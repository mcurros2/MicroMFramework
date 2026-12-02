import { SimpleGrid, useComponentDefaultProps, useMantineTheme } from "@mantine/core";
import { FiltersAccordionItemValue } from "../Filters/FiltersAccordion";
import { addFiltersEntity } from "../Filters/viewFiltersFunctions";
import { useResolvedEntityBuilder } from "../GetEntity/useResolvedEntityBuilder";
import { DataViewFormWithFilters, DataViewFormWithFiltersProps } from "./DataViewFormWithFilters";
import { DataViewPanelDefaultProps, DataViewPanelProps } from "./DataViewPanel";

export type DataViewPanelWithFiltersProps = DataViewPanelProps
    & Pick<DataViewFormWithFiltersProps, 'filterActionMode' | 'applyFiltersLabel' | 'showClearFilters' | 'clearFiltersLabel' | 'filtersAccordionProps' | 'DataViewContainer' | 'dataViewContainerProps'>;

export const DataViewPanelWithFiltersDefaultProps: Partial<DataViewPanelWithFiltersProps> = {
    ...DataViewPanelDefaultProps,
    filterActionMode: 'ApplyButton',
    showClearFilters: true,
    filtersAccordionProps: { defaultValue: FiltersAccordionItemValue },
}

export function DataViewPanelWithFilters(props: DataViewPanelWithFiltersProps) {

    const mergedProps = useComponentDefaultProps('DataViewPanelWithFilters', DataViewPanelWithFiltersDefaultProps, props);
    const {
        client, parentKeys, formMode, enableAdd, enableEdit, enableDelete, enableView, Card: CardProp,
        bgLight, bgDark, rowsContainerProps, containerCardProps, loadingComponent,
        entityConstructor, entityLoader, ...rest
    } = mergedProps;

    const theme = useMantineTheme();

    const { result: entityBuilder, ready: entityReady } = useResolvedEntityBuilder(client, parentKeys, entityConstructor
        ? { entityConstructor: (c, pk) => addFiltersEntity(entityConstructor(c, pk), c, pk) }
        : { entityLoader: async (c, pk) => addFiltersEntity(await entityLoader!(c, pk), c, pk) });

    return (
        <>
            {!entityReady || !entityBuilder ? (
                loadingComponent
            ) : (
                <DataViewFormWithFilters
                    {...rest}
                    RowsContainer={SimpleGrid}
                    RowsContainerProps={rowsContainerProps}
                    formMode={formMode}
                    enableAdd={enableAdd !== undefined ? enableAdd : (formMode === "view" ? false : undefined)}
                    enableEdit={enableEdit !== undefined ? enableEdit : (formMode === "view" ? false : undefined)}
                    enableDelete={enableDelete !== undefined ? enableDelete : (formMode === "view" ? false : undefined)}
                    enableView={enableView !== undefined ? enableView : (formMode === "view" ? true : undefined)}
                    entity={entityBuilder.entity}
                    viewName={entityBuilder.view}
                    Card={entityBuilder.Card || CardProp}
                    filtersEntity={entityBuilder.filtersEntity}
                />
            )}
        </>
    );
}
