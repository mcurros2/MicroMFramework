import { useComponentDefaultProps } from "@mantine/core";
import { HotkeyItem, useHotkeys } from "@mantine/hooks";
import { SpotlightAction, SpotlightProvider, SpotlightProviderProps } from "@mantine/spotlight";
import { ReactNode, useCallback, useMemo, useRef, useState } from "react";
import { validateKeyboardShortcut } from "../Core/KeyboardShortcut";
import { caseInsensitveAccentInsensitiveFilter } from "../Menu/caseInsensitveAccentInsensitiveFilter";
import { GroupedSpotlightAction } from "./GroupedSpotlightAction";
import { GroupedSpotlightFooter, GroupedSpotlightFooterProps } from "./GroupedSpotlightFooter";
import { GroupedSpotlightGroup, GroupedSpotlightGroups, GroupedSpotlightGroupsProps } from "./GroupedSpotlightGroups";
import { GroupedSpotlightNothingFound, GroupedSpotlightNothingFoundProps } from "./GroupedSpotlightNothingFound";
import { GroupedSpotlightScrollArea } from "./GroupedSpotlightScrollArea";
import { GROUPED_SPOTLIGHT_SHORTCUTS_GROUP, GroupedSpotlightShortcutAction } from "./GroupedSpotlightShortcuts";

export interface GroupedSpotlightProps extends Omit<SpotlightProviderProps, 'actionsWrapperComponent'> {
    showGroups?: boolean,
    showFooter?: boolean,
    resetGroupOnClose?: boolean,
    shortcutActions?: GroupedSpotlightShortcutAction[],
    groupsProps?: Partial<Omit<GroupedSpotlightGroupsProps, 'groups' | 'total' | 'shortcutsCount' | 'activeGroup' | 'onGroupChange'>>,
    footerProps?: GroupedSpotlightFooterProps,
    nothingFoundProps?: Omit<GroupedSpotlightNothingFoundProps, 'query' | 'activeGroup'>
}

export const GroupedSpotlightDefaultProps: Partial<GroupedSpotlightProps> = {
    showGroups: true,
    showFooter: true,
    resetGroupOnClose: true,
    filter: caseInsensitveAccentInsensitiveFilter,
    // page size: more actions are rendered as the list is scrolled
    limit: 50,
    scrollAreaComponent: GroupedSpotlightScrollArea,
    actionComponent: GroupedSpotlightAction,
    shortcut: 'mod + K',
    // the shortcut also opens the spotlight while the focus is in an input, textarea or select
    tagsToIgnore: []
};

const filterByGroup = (actions: SpotlightAction[], group: string | null) => {
    if (group === null) return actions;
    if (group === GROUPED_SPOTLIGHT_SHORTCUTS_GROUP) return actions.filter(action => action.keyboardShortcut);
    return actions.filter(action => action.group === group);
};


export function GroupedSpotlight(props: GroupedSpotlightProps) {
    const {
        actions: actionsProp, shortcutActions, filter, query: queryProp, onQueryChange, onSpotlightClose, nothingFoundMessage,
        showGroups, showFooter, resetGroupOnClose, groupsProps, footerProps: footerPropsProp, nothingFoundProps, shortcut, tagsToIgnore,
        limit, children, ...others
    } = useComponentDefaultProps('GroupedSpotlight', GroupedSpotlightDefaultProps, props);

    // The shortcut actions are regular actions without a group: they show up in "All" and in the shortcuts group
    const actions = useMemo<SpotlightAction[]>(
        () => shortcutActions && shortcutActions.length > 0 ? [...actionsProp, ...shortcutActions] : actionsProp,
        [actionsProp, shortcutActions]
    );

    const shortcutHotkeys = useMemo<HotkeyItem[]>(
        () => (shortcutActions ?? [])
            .filter(action => validateKeyboardShortcut(action.keyboardShortcut, `GroupedSpotlight shortcut action ${action.id}`))
            .map(action => [action.keyboardShortcut, () => action.onTrigger()]),
        [shortcutActions]
    );

    useHotkeys(shortcutHotkeys, tagsToIgnore);

    // The footer shows the shortcut that opens the spotlight (the first one when there are several)
    const footerShortcut = (Array.isArray(shortcut) ? shortcut[0] : shortcut) ?? undefined;
    const footerProps = useMemo(
        () => ({ shortcut: footerShortcut, ...(footerPropsProp ?? {}) }),
        [footerShortcut, footerPropsProp]
    );

    const [internalQuery, setInternalQuery] = useState('');
    const query = queryProp ?? internalQuery;
    const [activeGroup, setActiveGroup] = useState<string | null>(null);

    const handleQueryChange = useCallback((value: string) => {
        setInternalQuery(value);
        onQueryChange?.(value);
    }, [onQueryChange]);

    const handleClose = useCallback(() => {
        if (resetGroupOnClose) setActiveGroup(null);
        onSpotlightClose?.();
    }, [resetGroupOnClose, onSpotlightClose]);

    // Group names in order of first appearance: the pills do not move while the user types
    const groupNames = useMemo(() => {
        const names = new Set<string>();
        for (const action of actions) if (action.group) names.add(action.group);
        return [...names];
    }, [actions]);

    const matches = useMemo(() => filter!(query, actions), [filter, query, actions]);

    const groups = useMemo<GroupedSpotlightGroup[]>(() => {
        const counts = new Map<string, number>();
        for (const action of matches) if (action.group) counts.set(action.group, (counts.get(action.group) ?? 0) + 1);
        return groupNames.map(name => ({ name, count: counts.get(name) ?? 0 }));
    }, [matches, groupNames]);

    // undefined when no action has a keyboard shortcut: the shortcuts pill is not shown
    const hasShortcuts = useMemo(() => actions.some(action => action.keyboardShortcut), [actions]);
    const shortcutsCount = useMemo(
        () => hasShortcuts ? filterByGroup(matches, GROUPED_SPOTLIGHT_SHORTCUTS_GROUP).length : undefined,
        [hasShortcuts, matches]
    );

    const visible = useMemo(() => filterByGroup(matches, activeGroup), [matches, activeGroup]);

    // Spotlight filters on every render: it gets the list already computed here, so the actions are filtered once
    const groupFilter = useCallback(
        (spotlightQuery: string, spotlightActions: SpotlightAction[]) =>
            spotlightQuery === query ? visible : filterByGroup(filter!(spotlightQuery, spotlightActions), activeGroup),
        [query, visible, filter, activeGroup]
    );

    // The pages loaded by scrolling only count for the query and group they were loaded for
    const [paging, setPaging] = useState({ query, activeGroup, limit: limit! });
    const renderLimit = paging.query === query && paging.activeGroup === activeGroup ? paging.limit : limit!;
    const loadMore = () => {
        if (renderLimit < visible.length) setPaging({ query, activeGroup, limit: renderLimit + limit! });
    };

    // Spotlight renders the actions wrapper and only passes children to it. The wrapper is created once (a new
    // component on every render would remount the actions list) and reads the current data from this ref. The ref is
    // written in the same render that re-renders Spotlight (query and filter change), so the wrapper never sees stale data.
    const wrapperData = useRef({ groups, total: matches.length, shortcutsCount, activeGroup, showGroups, showFooter, groupsProps, footerProps, loadMore });
    wrapperData.current = { groups, total: matches.length, shortcutsCount, activeGroup, showGroups, showFooter, groupsProps, footerProps, loadMore };

    const ActionsWrapper = useMemo(() => function GroupedSpotlightActions({ children: actionsList }: { children: ReactNode }) {
        const data = wrapperData.current;
        return (
            <>
                {data.showGroups &&
                    <GroupedSpotlightGroups
                        {...data.groupsProps}
                        groups={data.groups}
                        total={data.total}
                        shortcutsCount={data.shortcutsCount}
                        activeGroup={data.activeGroup}
                        onGroupChange={setActiveGroup}
                    />
                }
                <div
                    style={{ display: 'contents' }}
                    data-shortcuts-first={data.activeGroup === GROUPED_SPOTLIGHT_SHORTCUTS_GROUP || undefined}
                    onScrollCapture={(event) => {
                        const list = event.target as HTMLElement;
                        if (list.scrollHeight - list.scrollTop - list.clientHeight < 200) wrapperData.current.loadMore();
                    }}
                >
                    {actionsList}
                </div>
                {data.showFooter && <GroupedSpotlightFooter {...data.footerProps} />}
            </>
        );
    }, []);

    return (
        <SpotlightProvider
            {...others}
            actions={actions}
            shortcut={shortcut}
            tagsToIgnore={tagsToIgnore}
            filter={groupFilter}
            limit={renderLimit}
            query={query}
            onQueryChange={handleQueryChange}
            onSpotlightClose={handleClose}
            actionsWrapperComponent={ActionsWrapper}
            nothingFoundMessage={nothingFoundMessage ?? <GroupedSpotlightNothingFound {...nothingFoundProps} query={query} activeGroup={activeGroup} />}
        >
            {children}
        </SpotlightProvider>
    );
}
