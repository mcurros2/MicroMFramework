import { useComponentDefaultProps, useMantineTheme } from "@mantine/core";
import { FiltersAccordionItemValue } from "../Filters/FiltersAccordion";
import { addFiltersEntity } from "../Filters/viewFiltersFunctions";
import { useResolvedEntityBuilder } from "../GetEntity/useResolvedEntityBuilder";
import { DataGridFormWithFilters, DataGridFormWithFiltersProps } from "./DataGridFormWithFilters";
import { DataGridPanelDefaultProps, DataGridPanelProps } from "./DataGridPanel";

export type DataGridPanelWithFiltersProps = DataGridPanelProps
    & Pick<DataGridFormWithFiltersProps, 'filterActionMode' | 'applyFiltersLabel' | 'showClearFilters' | 'clearFiltersLabel' | 'filtersAccordionProps' | 'DataGridContainer' | 'dataGridContainerProps'>;

export const DataGridPanelWithFiltersDefaultProps: Partial<DataGridPanelWithFiltersProps> = {
    ...DataGridPanelDefaultProps,
    filterActionMode: 'ApplyButton',
    showClearFilters: true,
    filtersAccordionProps: { defaultValue: FiltersAccordionItemValue },
}

export function DataGridPanelWithFilters(props: DataGridPanelWithFiltersProps) {

    const mergedProps = useComponentDefaultProps('DataGridPanelWithFilters', DataGridPanelWithFiltersDefaultProps, props);
    const {
        client, parentKeys, formMode, enableAdd, enableEdit, enableDelete, enableView, bgLight, bgDark, containerCardProps, loadingComponent,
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
                <DataGridFormWithFilters
                    {...rest}
                    parentKeys={parentKeys}
                    formMode={formMode}
                    enableAdd={enableAdd !== undefined ? enableAdd : (formMode === "view" ? false : undefined)}
                    enableEdit={enableEdit !== undefined ? enableEdit : (formMode === "view" ? false : undefined)}
                    enableDelete={enableDelete !== undefined ? enableDelete : (formMode === "view" ? false : undefined)}
                    enableView={enableView !== undefined ? enableView : (formMode === "view" ? true : undefined)}
                    entity={entityBuilder.entity}
                    viewName={entityBuilder.view}
                    filtersEntity={entityBuilder.filtersEntity}
                />
            )}
        </>
    );
}
