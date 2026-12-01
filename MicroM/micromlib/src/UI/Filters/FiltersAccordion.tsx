import { Accordion, AccordionProps, useComponentDefaultProps } from "@mantine/core";
import { IconFilter } from "@tabler/icons-react";
import { PropsWithChildren } from "react";

export const FiltersAccordionItemValue = 'filters';

export interface FiltersAccordionProps extends Omit<AccordionProps<false>, 'children'>, PropsWithChildren {
    appliedFiltersCount?: number,
    filtersTitle?: string,
}

export const FiltersAccordionDefaultProps: Partial<FiltersAccordionProps> = {
    variant: 'separated',
    filtersTitle: 'Filters',
}

export function FiltersAccordion(props: FiltersAccordionProps) {
    const { appliedFiltersCount, filtersTitle, children, ...rest } = useComponentDefaultProps('FiltersAccordion', FiltersAccordionDefaultProps, props);

    return (
        <Accordion {...rest}>
            <Accordion.Item value={FiltersAccordionItemValue}>
                <Accordion.Control icon={<IconFilter size="1rem" />}>
                    {appliedFiltersCount ? `(${appliedFiltersCount}) ` : ''}{filtersTitle}
                </Accordion.Control>
                <Accordion.Panel>
                    {children}
                </Accordion.Panel>
            </Accordion.Item>
        </Accordion>
    );
}
