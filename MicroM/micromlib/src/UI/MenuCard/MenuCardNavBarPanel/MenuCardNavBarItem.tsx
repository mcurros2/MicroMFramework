import { DefaultMantineColor, Group, MantineNumberSize, Text, ThemeIcon, Tooltip, TooltipProps, UnstyledButton, useComponentDefaultProps, useMantineTheme } from "@mantine/core";
import { ReactNode } from "react";
import { KeyboardShortcutLabel, useKeyboardShortcutKeys } from "../../Core/KeyboardShortcut";
import { NavBarMode } from "./MenuCardNavBarPanel";
import { NavBarThemeFunctions, NavBarThemeFunctionsDefaults, NavBarVariantStyles, NavBarVariantStylesDefaults } from "./navBarTheme";

export interface MenuCardNavBarItemProps {
    icon: ReactNode,
    label: string,
    active: boolean,
    mode: NavBarMode,
    href?: string,
    onClick?: () => void,
    keyboardShortcut?: string,
    radius?: MantineNumberSize,
    mb?: MantineNumberSize,
    brandColor?: DefaultMantineColor,
    textColor?: DefaultMantineColor,
    iconSize?: MantineNumberSize,
    tooltipProps?: Omit<TooltipProps, 'label' | 'children'>,
    variantStyles?: NavBarVariantStyles,
    themeFunctions?: NavBarThemeFunctions,
}

export const MenuCardNavBarItemDefaultProps: Partial<MenuCardNavBarItemProps> = {
    radius: 'md',
    textColor: 'gray',
    iconSize: 'lg',
    tooltipProps: { withArrow: true, position: 'right' },
    variantStyles: NavBarVariantStylesDefaults,
    themeFunctions: NavBarThemeFunctionsDefaults,
};

export function MenuCardNavBarItem(props: MenuCardNavBarItemProps) {
    const { icon, label, active, mode, href, onClick, keyboardShortcut, radius, mb, brandColor, textColor, iconSize, tooltipProps, variantStyles, themeFunctions } =
        useComponentDefaultProps('MenuCardNavBarItem', MenuCardNavBarItemDefaultProps, props);

    const theme = useMantineTheme();
    const fns = themeFunctions!;
    const linkProps = href ? { component: 'a' as const, href } : {};
    const labelColor = theme.colors[textColor!][variantStyles!.labelShade];
    const shortcutKeys = useKeyboardShortcutKeys(keyboardShortcut);

    if (mode === 'icons') {
        return (
            <Tooltip
                label={shortcutKeys ? <Group spacing="xs" noWrap>{label}<KeyboardShortcutLabel keys={shortcutKeys} /></Group> : label}
                {...tooltipProps}
            >
                <ThemeIcon
                    {...linkProps}
                    color={fns.getNavBarButtonsColor(theme, brandColor)} variant="transparent" size={iconSize} radius={radius} mb={mb}
                    onClick={onClick}
                    sx={{
                        color: labelColor,
                        ...fns.getNavBarIconItemStyles(theme, active, brandColor, variantStyles),
                    }}
                >
                    {icon}
                </ThemeIcon>
            </Tooltip>
        );
    }

    // text mode: the label is already visible, the tooltip only shows the shortcut
    return (
        <Tooltip label={shortcutKeys && <KeyboardShortcutLabel keys={shortcutKeys} />} disabled={!shortcutKeys} {...tooltipProps}>
            <UnstyledButton onClick={onClick} w="100%" mb={mb}
                sx={fns.getNavBarTextItemStyles(theme, active, brandColor, variantStyles)}
                {...linkProps}
            >
                <Group noWrap>
                    <ThemeIcon
                        className="menu-card-navbar-item-icon"
                        color={fns.getNavBarButtonsColor(theme, brandColor)} variant="transparent" size={iconSize} radius={radius}
                        sx={{
                            color: labelColor,
                            ...fns.getNavBarItemActiveStyles(theme, active, brandColor, variantStyles),
                        }}
                    >
                        {icon}
                    </ThemeIcon>
                    <Text className="menu-card-navbar-item-label"
                        sx={{ color: labelColor }}>
                        {label}
                    </Text>
                </Group>
            </UnstyledButton>
        </Tooltip>
    )
}
