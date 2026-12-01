// Parcel builds the types file by file and doesn't pick up ambient declarations by itself
// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="./mantineSpotlightStyles.d.ts" />
import { Center, createStyles, Group, rem, Text, UnstyledButton } from "@mantine/core";
import { SpotlightActionProps } from "@mantine/spotlight";
import useStyles from "@mantine/spotlight/esm/DefaultAction/DefaultAction.styles";
import { memo } from "react";
import { KeyboardShortcutLabel, useKeyboardShortcutKeys } from "../Core/KeyboardShortcut";

// The actions wrapper of GroupedSpotlight sets data-shortcuts-first while the shortcuts group is the active one
const useShortcutStyles = createStyles({
    actionShortcut: { '[data-shortcuts-first] &': { order: -1, width: rem(112) } }
});

// onTrigger and query change on every render of the list, but the row does not depend on them: onTrigger always
// does the same for a given action and the query is not shown
const sameAction = (prev: SpotlightActionProps, next: SpotlightActionProps) =>
    prev.action === next.action && prev.hovered === next.hovered && prev.radius === next.radius &&
    prev.styles === next.styles && prev.classNames === next.classNames;

/** Mantine's spotlight action (same markup and styles) plus the keyboard shortcut of the action, when it has one */
export const GroupedSpotlightAction = memo(function GroupedSpotlightAction(props: SpotlightActionProps) {
    const { action, styles, classNames, hovered, onTrigger, highlightQuery: _highlightQuery, highlightColor: _highlightColor, query: _query, radius, ...others } = props;

    const { classes } = useStyles({ radius }, { styles, classNames, name: 'Spotlight' });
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
                <div className={classes.actionBody} style={{ flex: 1 }}>
                    <Text>{action.title}</Text>
                    {action.description &&
                        <Text size="xs" className={classes.actionDescription} data-hovered={hovered || undefined}>{action.description}</Text>
                    }
                </div>
                {shortcutKeys && <KeyboardShortcutLabel keys={shortcutKeys} className={shortcutClasses.actionShortcut} />}
            </Group>
        </UnstyledButton>
    );
}, sameAction);
