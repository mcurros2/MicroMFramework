import { Accordion, AccordionProps, createStyles, useComponentDefaultProps } from "@mantine/core";
import { useUncontrolled } from "@mantine/hooks";
import { PropsWithChildren, ReactNode, useId } from "react";

export interface MicroMAccordionProps extends Omit<AccordionProps<false>, 'children' | 'multiple' | 'transitionDuration'>, PropsWithChildren {
    label: ReactNode,
    icon?: ReactNode,
    itemValue?: string,
}

const useStyles = createStyles(theme => ({
    panel: {
        ...theme.fn.fontStyles(),
        wordBreak: 'break-word',
        lineHeight: theme.lineHeight,
    },
    content: {
        padding: theme.spacing.md,
        paddingTop: `calc(${theme.spacing.xs} / 2)`,
    },
}));

/** Single-section accordion that keeps its content mounted while collapsed. */
export function MicroMAccordion(props: MicroMAccordionProps) {
    const accordionProps = useComponentDefaultProps('MicroMAccordion', {}, props);

    const {
        id, label, icon, itemValue = 'content', children, value, defaultValue, onChange,
        classNames, styles, unstyled, variant, ...rest
    } = useComponentDefaultProps('Accordion', { variant: 'default' }, accordionProps);

    const generatedId = useId();
    const accordionId = id ?? generatedId;
    const [currentValue, setValue] = useUncontrolled({ value, defaultValue, onChange, finalValue: null });

    const opened = currentValue === itemValue;
    const { classes } = useStyles(undefined, { name: 'Accordion', classNames, styles, unstyled, variant });

    return (
        <Accordion {...rest} id={accordionId} value={currentValue} onChange={setValue}
            multiple={false} transitionDuration={0} classNames={classNames} styles={styles} unstyled={unstyled} variant={variant}>
            <Accordion.Item value={itemValue}>
                <Accordion.Control icon={icon}>{label}</Accordion.Control>
                {/* Match the IDs Mantine assigns to the control and its panel. */}
                <div id={`${accordionId}-panel-${itemValue}`} role="region" aria-labelledby={`${accordionId}-control-${itemValue}`}
                    hidden={!opened} style={opened ? undefined : { display: 'none' }} className={classes.panel}>
                    <div className={classes.content}>{children}</div>
                </div>
            </Accordion.Item>
        </Accordion>
    );
}
