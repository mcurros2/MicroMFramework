import { DefaultMantineColor, MantineNumberSize, Navbar, NavbarProps, Stack, Tooltip, useComponentDefaultProps, useMantineTheme } from "@mantine/core";
import { HotkeyItem, useHotkeys } from "@mantine/hooks";
import { useSpotlight } from "@mantine/spotlight";
import { IconHome, IconSearch } from "@tabler/icons-react";
import { ComponentPropsWithoutRef, ReactNode, useMemo } from "react";
import { validateKeyboardShortcut } from "../../Core/KeyboardShortcut";
import { MenuItem } from "../../Menu/MenuItem";
import { parseMenuRoute } from "../../Router/MenuRoute";
import { navigateToRoute, normalizeRouteURL } from "../../Router/MicroMRouterState";
import { useMicroMRouter } from "../../Router/useMicroMRouter";
import { MenuCardNavBarItem, MenuCardNavBarItemProps } from "./MenuCardNavBarItem";
import { NavBarThemeFunctions, NavBarThemeFunctionsDefaults, NavBarVariantStyles, NavBarVariantStylesDefaults } from "./navBarTheme";

export type NavBarMode = 'icons' | 'text';
export type MenuMode = NavBarMode | 'collapsed';

type NavBarItemOverrides = Partial<Pick<MenuCardNavBarItemProps, 'iconSize' | 'tooltipProps' | 'radius' | 'textColor' | 'mb'>>;

export interface MenuCardNavBarPanelProps extends Omit<NavbarProps, 'children' | 'width'> {
    isLoggedIn?: boolean,
    rootItems: MenuItem[],
    Logo?: ReactNode,
    logoTooltip?: string,
    mode: NavBarMode,
    homeMenuId: string,
    homeLabel?: string,
    searchLabel?: string,
    homeKeyboardShortcut?: string,
    searchKeyboardShortcut?: string,
    triggerShortcutsOnInputs?: boolean,
    brandColor?: DefaultMantineColor,
    widthIcons?: string | number,
    widthText?: string | number,
    homeIcon?: ReactNode,
    searchIcon?: ReactNode,
    variantStyles?: NavBarVariantStyles,
    themeFunctions?: NavBarThemeFunctions,
    itemProps?: NavBarItemOverrides,
    searchItemProps?: NavBarItemOverrides,
    footer?: ReactNode,
    spacing?: MantineNumberSize,
    logoSectionProps?: ComponentPropsWithoutRef<typeof Navbar.Section>,
    itemsSectionProps?: ComponentPropsWithoutRef<typeof Navbar.Section>,
    footerSectionProps?: ComponentPropsWithoutRef<typeof Navbar.Section>,
}

export const MenuCardNavBarPanelDefaultProps: Partial<MenuCardNavBarPanelProps> = {
    logoTooltip: '',
    homeLabel: 'Home',
    searchLabel: 'Search the menu',
    triggerShortcutsOnInputs: true,
    widthIcons: '3.75rem',
    widthText: '15rem',
    homeIcon: <IconHome />,
    searchIcon: <IconSearch size="1.3rem" />,
    searchItemProps: { radius: 'xl', mb: 'xs' },
    variantStyles: NavBarVariantStylesDefaults,
    themeFunctions: NavBarThemeFunctionsDefaults,
    p: 'xs',
    pt: '0.2rem',
    pl: '0.845rem',
    spacing: 'sm',
    itemsSectionProps: { grow: true, mt: "md" }
};

const HOTKEYS_IGNORE_NONE: string[] = [];
const HOTKEYS_IGNORE_INPUTS = ['INPUT', 'TEXTAREA', 'SELECT'];

export function MenuCardNavBarPanel(props: MenuCardNavBarPanelProps) {
    const {
        isLoggedIn, rootItems, Logo, logoTooltip, mode, homeMenuId, homeLabel, searchLabel, homeKeyboardShortcut, searchKeyboardShortcut,
        triggerShortcutsOnInputs, brandColor,
        widthIcons, widthText, homeIcon, searchIcon, variantStyles, themeFunctions, itemProps, searchItemProps, footer,
        spacing, logoSectionProps, itemsSectionProps, footerSectionProps, bg, ...others
    } = useComponentDefaultProps('MenuCardNavBarPanel', MenuCardNavBarPanelDefaultProps, props);

    const theme = useMantineTheme();
    const fns = themeFunctions!;

    const search = useSpotlight();

    const { path, route } = useMicroMRouter();

    const menuRoute = parseMenuRoute(route);
    const activePath = menuRoute?.context?.originPath ?? path;
    const rootPath = activePath.split('/').filter(Boolean)[1];
    const homePath = `/${homeMenuId}`;

    const hotkeys = useMemo<HotkeyItem[]>(() => homeKeyboardShortcut && validateKeyboardShortcut(homeKeyboardShortcut, 'MenuCardNavBarPanel homeKeyboardShortcut')
        ? [[homeKeyboardShortcut, () => navigateToRoute(homePath)]]
        : [],
        [homeKeyboardShortcut, homePath]);

    useHotkeys(hotkeys, triggerShortcutsOnInputs ? HOTKEYS_IGNORE_NONE : HOTKEYS_IGNORE_INPUTS);

    return (
        <Navbar
            width={{ base: mode === 'text' ? widthText! : widthIcons! }}
            bg={bg ?? fns.getNavBarBackgroundColor(theme, brandColor, variantStyles)}
            {...others}
        >
            {Logo && (
                <Navbar.Section {...logoSectionProps}>
                    {mode === 'icons'
                        ? <Tooltip withArrow withinPortal={true} label={logoTooltip} position="right">{Logo}</Tooltip>
                        : Logo
                    }
                </Navbar.Section>
            )}
            <Navbar.Section {...itemsSectionProps}>
                <Stack spacing={spacing} >
                    <MenuCardNavBarItem
                        mode={mode}
                        icon={searchIcon}
                        label={searchLabel!}
                        active={false}
                        onClick={() => search.openSpotlight()}
                        keyboardShortcut={searchKeyboardShortcut}
                        brandColor={brandColor}
                        variantStyles={variantStyles}
                        themeFunctions={themeFunctions}
                        {...itemProps}
                        {...searchItemProps}
                    />
                    <MenuCardNavBarItem
                        mode={mode}
                        icon={homeIcon}
                        label={homeLabel!}
                        active={activePath === homePath}
                        href={normalizeRouteURL(homePath)}
                        keyboardShortcut={homeKeyboardShortcut}
                        brandColor={brandColor}
                        variantStyles={variantStyles}
                        themeFunctions={themeFunctions}
                        {...itemProps}
                    />
                    {isLoggedIn && rootItems.map((item) => (
                        <MenuCardNavBarItem
                            key={item.ID}
                            mode={mode}
                            icon={item.icon}
                            label={item.label}
                            active={rootPath === item.ID}
                            href={normalizeRouteURL(item.menuPath || '')}
                            keyboardShortcut={item.keyboardShortcut}
                            brandColor={brandColor}
                            variantStyles={variantStyles}
                            themeFunctions={themeFunctions}
                            {...itemProps}
                        />
                    ))}
                </Stack>
            </Navbar.Section>
            {footer && (
                <Navbar.Section {...footerSectionProps}>
                    {footer}
                </Navbar.Section>
            )}
        </Navbar>
    )
}
