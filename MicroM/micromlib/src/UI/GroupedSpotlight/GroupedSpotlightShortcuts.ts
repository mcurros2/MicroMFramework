import { ReactNode } from "react";

/** Value of the active group when the keyboard shortcuts pill is selected. It is not the group of any action */
export const GROUPED_SPOTLIGHT_SHORTCUTS_GROUP = '__keyboard_shortcuts__';

/** A keyboard shortcut that is not a menu item. It is listed, can be searched and triggered like any other action */
export interface GroupedSpotlightShortcutAction {
    id: string,
    title: string,
    /** The search looks in the description: without it the action is only found with an empty search */
    description?: string,
    icon?: ReactNode,
    keyboardShortcut: string,
    onTrigger: () => void,
}
