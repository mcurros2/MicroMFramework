import { Group, GroupProps, useComponentDefaultProps } from "@mantine/core";
import { ReactNode } from "react";
import { GroupedSpotlightGroupPill, GroupedSpotlightGroupPillProps } from "./GroupedSpotlightGroupPill";
import { GROUPED_SPOTLIGHT_SHORTCUTS_GROUP } from "./GroupedSpotlightShortcuts";

export interface GroupedSpotlightGroup {
    name: string,
    count: number
}

export interface GroupedSpotlightGroupsProps extends Omit<GroupProps, 'children'> {
    groups: GroupedSpotlightGroup[],
    total: number,
    shortcutsCount?: number,
    activeGroup: string | null,
    onGroupChange: (group: string | null) => void,
    allLabel?: ReactNode,
    shortcutsLabel?: ReactNode,
    hideEmptyGroups?: boolean,
    scrollable?: boolean,
    pillProps?: Partial<Omit<GroupedSpotlightGroupPillProps, 'label' | 'count' | 'active' | 'onClick'>>
}

export const GroupedSpotlightGroupsDefaultProps: Partial<GroupedSpotlightGroupsProps> = {
    allLabel: 'All',
    shortcutsLabel: 'Shortcuts',
    hideEmptyGroups: false,
    scrollable: true,
    spacing: 'xs',
    px: 'sm',
    pt: 'sm',
    pb: 4
};

export function GroupedSpotlightGroups(props: GroupedSpotlightGroupsProps) {
    const {
        groups, total, shortcutsCount, activeGroup, onGroupChange, allLabel, shortcutsLabel, hideEmptyGroups, scrollable, pillProps, sx, ...others
    } = useComponentDefaultProps('GroupedSpotlightGroups', GroupedSpotlightGroupsDefaultProps, props);

    if (groups.length === 0 && shortcutsCount === undefined) return null;

    const shortcutsActive = activeGroup === GROUPED_SPOTLIGHT_SHORTCUTS_GROUP;
    const showShortcuts = shortcutsCount !== undefined && (!hideEmptyGroups || shortcutsCount > 0 || shortcutsActive);

    const visibleGroups = hideEmptyGroups
        ? groups.filter(group => group.count > 0 || group.name === activeGroup)
        : groups;

    return (
        <Group
            {...others}
            role="group"
            noWrap={scrollable}
            sx={[
                scrollable ? { overflowX: 'auto', flexShrink: 0, '& > *': { flexShrink: 0 } } : { flexShrink: 0 },
                ...(Array.isArray(sx) ? sx : [sx])
            ]}
        >
            <GroupedSpotlightGroupPill
                {...pillProps}
                label={allLabel}
                count={total}
                active={activeGroup === null}
                onClick={() => onGroupChange(null)}
            />
            {showShortcuts &&
                <GroupedSpotlightGroupPill
                    {...pillProps}
                    label={shortcutsLabel}
                    count={shortcutsCount}
                    active={shortcutsActive}
                    disabled={shortcutsCount === 0 && !shortcutsActive}
                    onClick={() => onGroupChange(GROUPED_SPOTLIGHT_SHORTCUTS_GROUP)}
                />
            }
            {visibleGroups.map(group => (
                <GroupedSpotlightGroupPill
                    {...pillProps}
                    key={group.name}
                    label={group.name}
                    count={group.count}
                    active={activeGroup === group.name}
                    disabled={group.count === 0 && activeGroup !== group.name}
                    onClick={() => onGroupChange(group.name)}
                />
            ))}
        </Group>
    );
}
