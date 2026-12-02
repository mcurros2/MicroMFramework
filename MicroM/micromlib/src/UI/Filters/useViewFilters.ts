import { ReactNode, useMemo, useState } from "react";
import { Entity, EntityDefinition } from "../../Entity";
import { createEntityForm, useDynamicContent } from "../Core";
import { FilterActionMode, FilterValuesAndDescription, getCompoundLookupsPrefixColumns, getFilterValuesAndDescription } from "./viewFiltersFunctions";

export interface UseViewFiltersOptions {
    filtersEntity?: Entity<EntityDefinition>,
    visibleFilters?: string[],
    filterActionMode?: FilterActionMode,
    applyFiltersLabel?: string,
    showClearFilters?: boolean,
    clearFiltersLabel?: string,
}

export function useViewFilters({ filtersEntity, visibleFilters, filterActionMode, applyFiltersLabel, showClearFilters, clearFiltersLabel }: UseViewFiltersOptions) {
    const [filters, setFilters] = useState<Partial<FilterValuesAndDescription>>({});

    const dynamicFiltersForm = useMemo(() => filtersEntity ? createEntityForm({
        entity: filtersEntity,
        initialFormMode: 'add',
        showOK: filterActionMode !== 'OnValuesChange',
        OKText: applyFiltersLabel,
        showCancel: showClearFilters === true,
        CancelText: clearFiltersLabel,
        clearFiltersOnCancel: showClearFilters,
        disableOKIfNotDirty: false,
        filterActionMode,
        onSaved: () => setFilters(getFilterValuesAndDescription(filtersEntity.def.columns, visibleFilters, getCompoundLookupsPrefixColumns(filtersEntity))),
        onCancel: () => setFilters({}),
    }) : Promise.resolve(null), [filtersEntity, visibleFilters, filterActionMode, applyFiltersLabel, showClearFilters, clearFiltersLabel]);

    const contentState = useState<ReactNode>();
    useDynamicContent({ contentState, dynamicContent: dynamicFiltersForm });

    return {
        filterValues: filters.values,
        appliedFiltersCount: Object.keys(filters.description ?? {}).length,
        filtersForm: contentState[0],
    }
}
