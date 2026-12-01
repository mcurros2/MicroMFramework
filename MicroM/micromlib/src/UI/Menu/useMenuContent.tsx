import { MantineTheme } from "@mantine/core";
import { HotkeyItem, useHotkeys } from "@mantine/hooks";
import { closeSpotlight, SpotlightAction } from "@mantine/spotlight";
import { Dispatch, ReactNode, SetStateAction, useMemo, useState } from "react";
import { MicroMClient, MicroMClientClaimTypes } from "../../client";
import { normalizeKeyboardShortcut, validateKeyboardShortcut } from "../Core/KeyboardShortcut";
import type { MicroMModalSettings } from "../Core/ModalsManager";
import { navigateToRoute } from "../Router/MicroMRouterState";
import { closeAllModals, hasOpenModals, openModal } from "../Router/ModalNavigation";
import { getMenuItemContext, MenuItem, resolveMenuItemContent } from "./MenuItem";

export interface MenuContentProps {
    client: MicroMClient,
    setContent: Dispatch<SetStateAction<ReactNode>>,
    setOpened: Dispatch<SetStateAction<boolean>>,
    isLoggedIn: boolean | undefined,
    setIsLoggedIn: Dispatch<SetStateAction<boolean | undefined>>,
    loggedInInfo?: Partial<MicroMClientClaimTypes>,
    theme?: MantineTheme
}

export interface MenuConfigItem {
    menu: (props: MenuContentProps) => MenuItem[],
    isMain?: boolean
}

export interface UseMenuContentProps extends MenuContentProps {
    menus: Record<string, MenuConfigItem>,
    enableMenuSecurity?: boolean,
    searchMenuItemsWithContentOnly?: boolean,
    enableKeyboardShortcuts?: boolean,
    triggerShortcutsOnInputs?: boolean,
    /** Props of the modal an item opens in when it is triggered while another modal is open */
    menuItemModalProps?: MicroMModalSettings
}

const DEFAULT_MENU_ITEM_MODAL_PROPS: MicroMModalSettings = { size: 'xl' };

const HOTKEYS_IGNORE_NONE: string[] = [];
const HOTKEYS_IGNORE_INPUTS = ['INPUT', 'TEXTAREA', 'SELECT'];

export interface MenuItemActionProps {
    item: MenuItem,
    setContent: Dispatch<SetStateAction<ReactNode>>,
    setOpened: Dispatch<SetStateAction<boolean>>,
    clearContent: boolean,
    defaultLoadingComponent?: ReactNode,
    onActiveChange: Dispatch<SetStateAction<string>>,
    onSubitemActiveChange: Dispatch<SetStateAction<string>>,
    autoHideNavBarOnClick?: boolean,
    menuItemModalProps?: MicroMModalSettings
}

export interface MenuContentResult {
    activeIDState: [string, Dispatch<SetStateAction<string>>],
    subitemActiveIDState: [string, Dispatch<SetStateAction<string>>],
    items: MenuItem[],
    actions: SpotlightAction[],
    menuPathsDictionary: Record<string, MenuItem>
}

export interface UseMenuContentResult {
    menus: Record<string, MenuContentResult>,
    mainMenuId: string,
    mainMenu: MenuContentResult
}

const triggerItemAction = async (props: MenuItemActionProps) => {
    const { item, setOpened, onActiveChange, onSubitemActiveChange, autoHideNavBarOnClick, menuItemModalProps } = props;

    // the page below a modal does not change, so neither does the active item
    const overModals = hasOpenModals() && !!item.content && !item.subitems && item.openInModal !== false;

    if (!overModals) {
        if (!item.noActive) {
            onActiveChange(item.ID);
            onSubitemActiveChange(item.ID);
        }
        else {
            onActiveChange('');
            onSubitemActiveChange('');
        }
    }

    if (item.onClick) {
        await item.onClick(getMenuItemContext(item));
    }

    if ((item.content || item.subitems) && item.menuPath) {
        if (overModals) {
            // open rejects when the item is already open in a modal: it is not opened twice
            await openModal({
                id: item.menuPath,
                content: resolveMenuItemContent(item),
                modalProps: { title: item.label, ...menuItemModalProps }
            }).catch(() => { });
        }
        else if (!hasOpenModals() || await closeAllModals()) {
            navigateToRoute(item.menuPath);
        }
    }

    if (autoHideNavBarOnClick && !item.subitems) setOpened(false);
}

const populateMenuPaths = (items: MenuItem[], parentPath: string, parentDescription: string, menuId: string) => {
    items.forEach(item => {
        item.menuId = menuId;

        const currentPath = `${parentPath}/${item.ID}`;
        item.menuPath = currentPath;

        const currentDescription = parentDescription
            ? `${parentDescription} / ${item.label}`
            : item.label;

        item.menuPathDescription = currentDescription;

        if (item.subitems && item.subitems.length > 0) {
            populateMenuPaths(item.subitems, currentPath, currentDescription, menuId);
        }
    });
};

const createMenuDictionary = (items: MenuItem[], dictionary: Record<string, MenuItem> = {}) => {
    for (const item of items) {
        if (item.menuPath) {
            dictionary[item.menuPath] = item;

            if (item.subitems && item.subitems.length > 0) {
                createMenuDictionary(item.subitems, dictionary);
            }
        }
    }
    return dictionary;
};

const filterEnabledItems = (items: MenuItem[], menuId: string, enabled: ReadonlySet<string>): MenuItem[] => {
    return items
        .filter(item => enabled.has(`${menuId}_${item.ID}`))
        .map(item => {
            if (item.subitems) {
                const filteredSubitems = filterEnabledItems(item.subitems, menuId, enabled);
                return {
                    ...item,
                    subitems: filteredSubitems.length > 0 ? filteredSubitems : undefined
                };
            }
            return item;
        });
};

const createSpotlightActions = (items: MenuItem[], baseActionProps: Omit<MenuItemActionProps, 'item' | 'autoHideNavBarOnClick'>, searchMenuItemsWithContentOnly: boolean, actions: SpotlightAction[] = []): SpotlightAction[] => {
    for (const item of items) {
        if (item.section === 'items') {
            const group = item.menuPathDescription
                ?.split("/")
                .map(part => part.trim())
                .filter(Boolean)[0];

            if (!searchMenuItemsWithContentOnly || item.content || item.onClick) {
                actions.push({
                    id: item.ID,
                    title: item.label,
                    description: `${item.menuPathDescription}${item.description ? ` - ${item.description}` : ""}`,
                    group,
                    icon: item.icon,
                    keyboardShortcut: item.keyboardShortcut,
                    onTrigger: () => triggerItemAction({ ...baseActionProps, item }),
                });
            }
            if (item.subitems) {
                createSpotlightActions(item.subitems, baseActionProps, searchMenuItemsWithContentOnly, actions);
            }
        }
    }
    return actions;
};

// The hotkey does the same as clicking the item: it never resolves item.content, so no entity is loaded here
const createMenuHotkeys = (items: MenuItem[], baseActionProps: Omit<MenuItemActionProps, 'item' | 'autoHideNavBarOnClick'>, hotkeys: HotkeyItem[] = [], used: Map<string, string> = new Map()): HotkeyItem[] => {
    for (const item of items) {
        if (item.keyboardShortcut && validateKeyboardShortcut(item.keyboardShortcut, `menu item ${item.menuPath}`)) {
            const shortcut = normalizeKeyboardShortcut(item.keyboardShortcut);
            const usedBy = used.get(shortcut);
            if (usedBy) {
                console.warn(`Keyboard shortcut "${item.keyboardShortcut}" of menu item ${item.menuPath} ignored: already used by ${usedBy}.`);
            }
            else {
                used.set(shortcut, item.menuPath ?? item.ID);
                hotkeys.push([shortcut, () => { closeSpotlight(); triggerItemAction({ ...baseActionProps, item }); }]);
            }
        }
        if (item.subitems) createMenuHotkeys(item.subitems, baseActionProps, hotkeys, used);
    }
    return hotkeys;
};

const createMenuStateSetters =(menuIds: string[], setState: Dispatch<SetStateAction<Record<string, string>>>) => Object.fromEntries(menuIds.map(menuId => [
    menuId,
    ((value: SetStateAction<string>) => {
        setState(current => {
            const currentValue = current[menuId] ?? '';
            const nextValue = typeof value === 'function' ? value(currentValue) : value;
            return nextValue === currentValue ? current : { ...current, [menuId]: nextValue };
        });
    }) as Dispatch<SetStateAction<string>>
]));

export function useMenuContent(props: UseMenuContentProps): UseMenuContentResult {
    const {
        menus: menuConfig, client, setContent, setOpened, isLoggedIn, setIsLoggedIn, loggedInInfo, theme, enableMenuSecurity = true, searchMenuItemsWithContentOnly = true,
        enableKeyboardShortcuts = true, triggerShortcutsOnInputs = true, menuItemModalProps = DEFAULT_MENU_ITEM_MODAL_PROPS
    } = props;

    const menuIds = useMemo(() => Object.keys(menuConfig), [menuConfig]);

    const mainMenuId = useMemo(() => {
        const mainMenuIds = Object.entries(menuConfig)
            .filter(([, config]) => config.isMain)
            .map(([menuId]) => menuId);

        if (mainMenuIds.length !== 1) {
            throw new Error(`useMenuContent requires exactly one main menu; received ${mainMenuIds.length}.`);
        }

        return mainMenuIds[0];
    }, [menuConfig]);

    const [activeIds, setActiveIds] = useState<Record<string, string>>({});
    const [subitemActiveIds, setSubitemActiveIds] = useState<Record<string, string>>({});

    const activeSetters = useMemo(
        () => createMenuStateSetters(menuIds, setActiveIds),
        [menuIds]
    );
    const subitemActiveSetters = useMemo(
        () => createMenuStateSetters(menuIds, setSubitemActiveIds),
        [menuIds]
    );

    const materializedMenus = useMemo(() => {
        const enabledMenus: ReadonlySet<string> = isLoggedIn && enableMenuSecurity
            ? client.getMenus()
            : new Set<string>() as ReadonlySet<string>;
        const menuProps: MenuContentProps = {
            client,
            setContent,
            setOpened,
            isLoggedIn,
            setIsLoggedIn,
            loggedInInfo,
            theme
        };

        return Object.fromEntries(Object.entries(menuConfig).map(([menuId, config]) => {
            const allItems = config.menu(menuProps);
            populateMenuPaths(allItems, `/${menuId}`, '', menuId);

            const items = isLoggedIn
                ? enableMenuSecurity
                    ? filterEnabledItems(allItems, menuId, enabledMenus)
                    : allItems
                : [];

            return [menuId, {
                items,
                menuPathsDictionary: createMenuDictionary(items)
            }];
        }));
    }, [menuConfig, client, setContent, setOpened, isLoggedIn, setIsLoggedIn, loggedInInfo, theme, enableMenuSecurity]);

    // Only the main menu: the items of the other menus need a context (parentKeys) that a global hotkey doesn't have.
    // It doesn't depend on the active ids, so the listener is not reinstalled on every navigation
    const hotkeys = useMemo(() => enableKeyboardShortcuts
        ? createMenuHotkeys(materializedMenus[mainMenuId].items, {
            setContent,
            setOpened,
            clearContent: true,
            onActiveChange: activeSetters[mainMenuId],
            onSubitemActiveChange: subitemActiveSetters[mainMenuId],
            menuItemModalProps
        })
        : [],
        [enableKeyboardShortcuts, materializedMenus, mainMenuId, setContent, setOpened, activeSetters, subitemActiveSetters, menuItemModalProps]);

    useHotkeys(hotkeys, triggerShortcutsOnInputs ? HOTKEYS_IGNORE_NONE : HOTKEYS_IGNORE_INPUTS);

    const menus = useMemo(() => Object.fromEntries(menuIds.map(menuId => {
        const materializedMenu = materializedMenus[menuId];
        const baseActionProps = {
            setContent,
            setOpened,
            clearContent: true,
            onActiveChange: activeSetters[menuId],
            onSubitemActiveChange: subitemActiveSetters[menuId],
            menuItemModalProps
        };

        const result: MenuContentResult = {
            activeIDState: [activeIds[menuId] ?? '', activeSetters[menuId]],
            subitemActiveIDState: [subitemActiveIds[menuId] ?? '', subitemActiveSetters[menuId]],
            items: materializedMenu.items,
            actions: createSpotlightActions(materializedMenu.items, baseActionProps, searchMenuItemsWithContentOnly),
            menuPathsDictionary: materializedMenu.menuPathsDictionary
        };

        return [menuId, result];
    })), [menuIds, materializedMenus, setContent, setOpened, activeIds, activeSetters, subitemActiveIds, subitemActiveSetters, searchMenuItemsWithContentOnly, menuItemModalProps]);

    return useMemo(() => ({
        menus,
        mainMenuId,
        mainMenu: menus[mainMenuId]
    }), [menus, mainMenuId]);
}

export type UseMenuContentReturnType = UseMenuContentResult;
