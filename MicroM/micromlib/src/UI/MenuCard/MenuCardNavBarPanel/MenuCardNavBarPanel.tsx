import { DefaultMantineColor, MantineNumberSize, Navbar, NavbarProps, Stack, Tooltip, useComponentDefaultProps, useMantineTheme } from "@mantine/core";
import { useSpotlight } from "@mantine/spotlight";
import { IconHome, IconSearch } from "@tabler/icons-react";
import { ComponentPropsWithoutRef, ReactNode } from "react";
import { MenuItem } from "../../Menu/MenuItem";
import { parseMenuRoute } from "../../Router/MenuRoute";
import { normalizeRouteURL } from "../../Router/MicroMRouterState";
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
    homeMenuId?: string,
    homeLabel?: string,
    showSearch?: boolean,
    searchLabel?: string,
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
    showSearch: true,
    searchLabel: 'Search the menu',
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

function MenuCardNavBarSearchItem(props: Omit<MenuCardNavBarItemProps, 'active' | 'href' | 'onClick'>) {
    const { openSpotlight } = useSpotlight();
    return <MenuCardNavBarItem {...props} active={false} onClick={openSpotlight} />;
}

export function MenuCardNavBarPanel(props: MenuCardNavBarPanelProps) {
    const {
        isLoggedIn, rootItems, Logo, logoTooltip, mode, homeMenuId, homeLabel, showSearch, searchLabel, brandColor,
        widthIcons, widthText, homeIcon, searchIcon, variantStyles, themeFunctions, itemProps, searchItemProps, footer,
        spacing, logoSectionProps, itemsSectionProps, footerSectionProps, bg, ...others
    } = useComponentDefaultProps('MenuCardNavBarPanel', MenuCardNavBarPanelDefaultProps, props);

    const theme = useMantineTheme();
    const fns = themeFunctions!;

    const { path, route } = useMicroMRouter();

    const menuRoute = parseMenuRoute(route);
    const activePath = menuRoute?.context?.originPath ?? path;
    const rootPath = activePath.split('/').filter(Boolean)[1];
    const homePath = homeMenuId ? `/${homeMenuId}` : undefined;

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
                    {showSearch && (
                        <MenuCardNavBarSearchItem
                            mode={mode}
                            icon={searchIcon}
                            label={searchLabel!}
                            brandColor={brandColor}
                            variantStyles={variantStyles}
                            themeFunctions={themeFunctions}
                            {...itemProps}
                            {...searchItemProps}
                        />
                    )}
                    {homePath && (
                        <MenuCardNavBarItem
                            mode={mode}
                            icon={homeIcon}
                            label={homeLabel!}
                            active={activePath === homePath}
                            href={normalizeRouteURL(homePath)}
                            brandColor={brandColor}
                            variantStyles={variantStyles}
                            themeFunctions={themeFunctions}
                            {...itemProps}
                        />
                    )}
                    {isLoggedIn && rootItems.map((item) => (
                        <MenuCardNavBarItem
                            key={item.ID}
                            mode={mode}
                            icon={item.icon}
                            label={item.label}
                            active={rootPath === item.ID}
                            href={normalizeRouteURL(item.menuPath || '')}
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
