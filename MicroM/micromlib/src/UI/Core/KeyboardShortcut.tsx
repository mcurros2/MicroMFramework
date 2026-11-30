import { Group, GroupProps, Kbd, KbdProps, useComponentDefaultProps } from "@mantine/core";
import { useOs } from "@mantine/hooks";
import { useMemo } from "react";

const MAC_KEYS: Record<string, string> = { mod: '⌘', meta: '⌘', ctrl: '⌃', alt: '⌥', shift: '⇧' };
const DEFAULT_KEYS: Record<string, string> = { mod: 'Ctrl', meta: 'Meta', ctrl: 'Ctrl', alt: 'Alt', shift: 'Shift' };

const REQUIRED_MODIFIERS = ['mod', 'ctrl', 'meta', 'alt'];

const splitKeyboardShortcut = (shortcut: string) => shortcut.toLowerCase().split('+').map(part => part.trim()).filter(Boolean);

export function normalizeKeyboardShortcut(shortcut: string): string {
    return splitKeyboardShortcut(shortcut).join('+');
}

export function validateKeyboardShortcut(shortcut: string, source: string): boolean {
    const valid = splitKeyboardShortcut(shortcut).some(part => REQUIRED_MODIFIERS.includes(part));
    if (!valid) console.error(`Keyboard shortcut "${shortcut}" (${source}) ignored: it must include mod, ctrl, meta or alt.`);
    return valid;
}

export function formatKeyboardShortcut(shortcut: string, mac: boolean): string[] {
    const names = mac ? MAC_KEYS : DEFAULT_KEYS;
    return splitKeyboardShortcut(shortcut).map(part => names[part] ?? (part.length === 1 ? part.toUpperCase() : part.charAt(0).toUpperCase() + part.slice(1)));
}

export function useKeyboardShortcutKeys(shortcut: string | undefined): string[] | undefined {
    const os = useOs();
    return useMemo(() => {
        if (!shortcut || os === 'undetermined' || os === 'ios' || os === 'android') return undefined;
        return formatKeyboardShortcut(shortcut, os === 'macos');
    }, [shortcut, os]);
}

export interface KeyboardShortcutLabelProps extends Omit<GroupProps, 'children'> {
    keys: string[],
    kbdProps?: Omit<KbdProps, 'children'>
}

export const KeyboardShortcutLabelDefaultProps: Partial<KeyboardShortcutLabelProps> = {
    spacing: 4,
    noWrap: true,
    kbdProps: { size: 'xs' }
};

export function KeyboardShortcutLabel(props: KeyboardShortcutLabelProps) {
    const { keys, kbdProps, ...others } = useComponentDefaultProps('KeyboardShortcutLabel', KeyboardShortcutLabelDefaultProps, props);

    return (
        <Group {...others}>
            {keys.map(key => <Kbd key={key} {...kbdProps}>{key}</Kbd>)}
        </Group>
    );
}
