import { Accordion, AccordionProps, useComponentDefaultProps } from "@mantine/core";
import { IconFilter } from "@tabler/icons-react";
import { PropsWithChildren } from "react";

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
        <Accordion {...rest}>
            <Accordion.Item value={FiltersAccordionItemValue}>
                <Accordion.Control icon={<IconFilter size="1rem" />}>
                    {appliedFiltersCount ? `(${appliedFiltersCount}) ` : ''}{appliedFiltersCount === 1 ? filterTitle : filtersTitle}
                </Accordion.Control>
                <Accordion.Panel>
                    {children}
                </Accordion.Panel>
            </Accordion.Item>
        </Accordion>
    );
}
