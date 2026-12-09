import { AccordionProps, useComponentDefaultProps } from "@mantine/core";
import { IconFilter } from "@tabler/icons-react";
import { PropsWithChildren } from "react";
import { MicroMAccordion } from "../Core/MicroMAccordion";

export const FiltersAccordionItemValue = 'filters';

export interface FiltersAccordionProps extends Omit<AccordionProps<false>, 'children'>, PropsWithChildren {
    appliedFiltersCount?: number,
    /** Title without applied filters or with more than one */
    filtersTitle?: string,
    /** Title with exactly one applied filter */
    filterTitle?: string,
}

export const FiltersAccordionDefaultProps: Partial<FiltersAccordionProps> = {
    variant: 'separated',
    filtersTitle: 'Filters',
    filterTitle: 'Filter',
}

export function FiltersAccordion(props: FiltersAccordionProps) {
    const { appliedFiltersCount, filtersTitle, filterTitle, children, ...rest } = useComponentDefaultProps('FiltersAccordion', FiltersAccordionDefaultProps, props);

    return (
        <MicroMAccordion {...rest} itemValue={FiltersAccordionItemValue} icon={<IconFilter size="1rem" />}
            label={<>{appliedFiltersCount ? `(${appliedFiltersCount}) ` : ''}{appliedFiltersCount === 1 ? filterTitle : filtersTitle}</>}>
            {children}
        </MicroMAccordion>
    );
}
