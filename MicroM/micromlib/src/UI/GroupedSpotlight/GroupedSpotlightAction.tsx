// Parcel builds the types file by file and doesn't pick up ambient declarations by itself
// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="./mantineSpotlightStyles.d.ts" />
import { Center, createStyles, Group, Highlight, Text, UnstyledButton } from "@mantine/core";
import { SpotlightActionProps } from "@mantine/spotlight";
import useStyles from "@mantine/spotlight/esm/DefaultAction/DefaultAction.styles";
import { KeyboardShortcutLabel, useKeyboardShortcutKeys } from "../Core/KeyboardShortcut";

// Only what Mantine's action doesn't have: the keyboard shortcut at the end of the row
const useShortcutStyles = createStyles({
    actionBody: { flex: 1, minWidth: 0 },
    actionShortcut: { flexShrink: 0 }
});

/** Mantine's spotlight action (same markup and styles) plus the keyboard shortcut of the action, when it has one */
export function GroupedSpotlightAction(props: SpotlightActionProps) {
    const { action, styles, classNames, hovered, onTrigger, highlightQuery, highlightColor, query, radius, ...others } = props;

    const { classes, cx } = useStyles({ radius }, { styles, classNames, name: 'Spotlight' });
    const { classes: shortcutClasses } = useShortcutStyles(undefined, { styles, classNames, name: 'Spotlight' });

    const shortcutKeys = useKeyboardShortcutKeys(action.keyboardShortcut);

    return (
        <UnstyledButton
            className={classes.action}
            data-hovered={hovered || undefined}
            tabIndex={-1}
            onMouseDown={(event) => event.preventDefault()}
            onClick={onTrigger}
            {...others}
        >
            <Group noWrap>
                {action.icon && <Center className={classes.actionIcon} data-hovered={hovered || undefined}>{action.icon}</Center>}
                <div className={cx(classes.actionBody, shortcutClasses.actionBody)}>
                    <Highlight highlightColor={highlightColor} className={classes.actionHighlight} highlight={highlightQuery ? query : ''}>
                        {action.title}
                    </Highlight>
                    {action.description &&
                        <Text size="xs" className={classes.actionDescription} data-hovered={hovered || undefined}>{action.description}</Text>
                    }
                </div>
                {shortcutKeys && <KeyboardShortcutLabel keys={shortcutKeys} className={shortcutClasses.actionShortcut} />}
            </Group>
        </UnstyledButton>
    );
}
