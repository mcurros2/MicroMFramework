import { MicroMClient, ValuesObject } from "../../client";
import { ColumnsObject, Entity, EntityDefinition, getOrderedCompoundKeyMappings, setValues, SYSTEM_COLUMNS_NAMES } from "../../Entity";
import type { EntityGridBuilderProps } from "../GetEntity/GetEntity";

export type FilterActionMode = 'ApplyButton' | 'OnValuesChange';

export interface FilterValuesAndDescription {
    /** Filter values by column name */
    values: ValuesObject,
    /** Applied filters description by column prompt */
    description: ValuesObject,
}

export function getFilterValuesAndDescription(columns: ColumnsObject, visibleFilters?: string[], excludedDescriptions?: string[]): FilterValuesAndDescription {
    const values: ValuesObject = {};
    const description: ValuesObject = {};
    for (const col_name in columns) {
        if (SYSTEM_COLUMNS_NAMES.includes(col_name)) continue;

        const col = columns[col_name];
        const value = col.value;
        values[col_name] = value;
        if (visibleFilters === undefined || visibleFilters.includes(col_name)) {
            if (value && (value !== col.defaultValue) && !excludedDescriptions?.includes(col_name)) {
                description[col.prompt] = col.valueDescription || value;
            }
        }
    }
    return { values, description };
}

/** Columns of each compound lookup except the last one, so the lookup is described as a single filter */
export function getCompoundLookupsPrefixColumns(entity: Entity<EntityDefinition>) {
    return Object.values(entity.def.lookups).flatMap(lookup => {
        if (!lookup.compoundKeyGroupName) return [];
        const lookupDef = lookup.entityConstructor(entity.API.client).def;
        const group = lookupDef.views[lookup.view ?? lookupDef.standardView() ?? '']?.compoundKeyGroups?.[lookup.compoundKeyGroupName];
        return group ? getOrderedCompoundKeyMappings(group).slice(0, -1).map(([columnName]) => columnName) : [];
    });
}

export function addFiltersEntity<T extends EntityGridBuilderProps>(builder: T, client: MicroMClient, parentKeys?: ValuesObject) {
    return { ...builder, filtersEntity: builder.entity.def.views[builder.view]?.FiltersEntity?.(client, parentKeys) };
}

export function setFiltersEntityValues(filterEntity: Entity<EntityDefinition>, filterValues?: ValuesObject, filtersDescription?: ValuesObject) {
    setValues(filterEntity.def.columns, filterValues, null, undefined, true);
    Object.values(filterEntity.def.columns).forEach(col => {
        const description = filtersDescription?.[col.prompt];
        if (description && typeof description === 'string') {
            col.valueDescription = description;
        }
    });
}
