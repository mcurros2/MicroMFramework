import { ReactNode, useMemo, useState } from "react";
import { Entity, EntityDefinition } from "../../Entity";
import { createEntityForm, useDynamicContent } from "../Core";
import { FilterActionMode, FilterValuesAndDescription, getFilterValuesAndDescription } from "./viewFiltersFunctions";

export function useViewFilters(filtersEntity?: Entity<EntityDefinition>, visibleFilters?: string[], filterActionMode?: FilterActionMode) {
    const [filters, setFilters] = useState<Partial<FilterValuesAndDescription>>({});

    const dynamicFiltersForm = useMemo(() => filtersEntity ? createEntityForm({
        entity: filtersEntity,
        initialFormMode: 'add',
        showCancel: false,
        showOK: filterActionMode !== 'OnValuesChange',
        filterActionMode,
        onSaved: () => setFilters(getFilterValuesAndDescription(filtersEntity.def.columns, visibleFilters)),
    }) : Promise.resolve(null), [filtersEntity, visibleFilters, filterActionMode]);

    const contentState = useState<ReactNode>();
    useDynamicContent({ contentState, dynamicContent: dynamicFiltersForm });

    return {
        filterValues: filters.values,
        appliedFiltersCount: Object.keys(filters.description ?? {}).length,
        filtersForm: contentState[0],
    }
}
