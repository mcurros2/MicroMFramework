import { Anchor, AnchorProps, Box, BoxProps, Card, CardProps, CSSObject, DefaultMantineColor, DefaultProps, getSize, Group, GroupProps, MantineNumberSize, MantineSize, packSx, SimpleGrid, SimpleGridProps, Stack, Text, Title, TitleOrder, TitleProps, Tooltip, useComponentDefaultProps, useMantineTheme } from "@mantine/core";
import { ComponentType, Fragment, isValidElement, PropsWithChildren, ReactNode } from "react";
import { KeyboardShortcutLabel, useKeyboardShortcutKeys } from "../../Core/KeyboardShortcut";
import { MenuItem } from "../../Menu/MenuItem";
import { navigateToRoute, normalizeRouteURL } from "../../Router/MicroMRouterState";


export type SubitemsDisplayMode = 'group' | 'grid' | 'custom';

export type MenuCardItemGridContainerProps = Omit<SimpleGridProps, 'children'>;

interface MenuCardItemBaseProps extends Omit<CardProps, 'children'> {
    item: MenuItem,
    routeBuilder?: (path: string) => string,
    hoverStyles?: CSSObject,
    titleOrder?: TitleOrder,
    titleColorLight?: DefaultMantineColor,
    titleColorDark?: DefaultMantineColor,
    headerSpacing?: MantineNumberSize,
    shortcutSpacing?: MantineNumberSize,
    shortcutSize?: MantineSize,
    shortcutSeparator?: ReactNode,
    noIconIndent?: MantineNumberSize,
    showDescription?: boolean,
    shortcutAnchorProps?: Omit<React.ComponentPropsWithoutRef<typeof Anchor>, 'href' | 'size'>,
    iconContainerProps?: Omit<BoxProps, 'children'>,
    headerProps?: Partial<Omit<GroupProps, 'children'>>,
    titleProps?: Omit<TitleProps, 'children' | 'order' | 'color'>,
    titleAnchorProps?: Omit<AnchorProps, 'children'>,
    noShortcutsIndicator?: ReactNode,
    navigationMode?: 'navigateOnCardClick' | 'navigateOnTitleClick' | 'disabled',
}

// An empty fragment (icon: <></>) is treated as no icon
function hasIcon(icon: ReactNode) {
    if (icon === null || icon === undefined || typeof icon === 'boolean') return false;
    if (isValidElement<PropsWithChildren>(icon) && icon.type === Fragment) {
        const children = icon.props.children;
        return children !== null && children !== undefined && children !== false;
    }
    return true;
}

interface SubitemsGroupModeProps {
    subitemsDisplayMode?: 'group',
    gridContainerProps?: never,
    shortcutColumnsThreshold?: never,
    SubitemsContainer?: never,
    SubitemsContainerProps?: never,
}

interface SubitemsGridModeProps {
    subitemsDisplayMode: 'grid',
    gridContainerProps?: MenuCardItemGridContainerProps,
    shortcutColumnsThreshold?: number,
    SubitemsContainer?: never,
    SubitemsContainerProps?: never,
}

interface SubitemsCustomModeProps<TContainerProps extends DefaultProps> {
    subitemsDisplayMode: 'custom',
    SubitemsContainer: ComponentType<PropsWithChildren & TContainerProps>,
    SubitemsContainerProps?: Partial<TContainerProps>,
    gridContainerProps?: never,
    shortcutColumnsThreshold?: never,
}

export type MenuCardItemProps<TContainerProps extends DefaultProps = DefaultProps> = MenuCardItemBaseProps & (
    SubitemsGroupModeProps | SubitemsGridModeProps | SubitemsCustomModeProps<TContainerProps>
);


export interface MenuCardItemResolvedProps extends MenuCardItemBaseProps {
    subitemsDisplayMode?: SubitemsDisplayMode,
    gridContainerProps?: MenuCardItemGridContainerProps,
    shortcutColumnsThreshold?: number,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    SubitemsContainer?: ComponentType<any>,
    SubitemsContainerProps?: Record<string, unknown>,
}

export const MenuCardItemDefaultProps: Partial<MenuCardItemResolvedProps> = {
    routeBuilder: path => path,
    shadow: 'sm',
    withBorder: true,
    hoverStyles: { transform: 'scale(1.02)', boxShadow: 'var(--mantine-shadow-md)' },
    titleOrder: 4,
    titleColorLight: 'gray.7',
    titleColorDark: undefined,
    headerSpacing: 'xs',
    shortcutSpacing: '0.3rem',
    shortcutSize: 'sm',
    shortcutSeparator: <Text size="xs" color="dimmed">·</Text>,
    noIconIndent: '2.1rem',
    subitemsDisplayMode: 'group',
    gridContainerProps: {
        cols: 2,
        spacing: 'md',
        verticalSpacing: '0.3rem',
        breakpoints: [
            { maxWidth: '30rem', cols: 1 },
        ],
    },
    navigationMode: 'navigateOnCardClick',
    headerProps: { align: 'flex-start' },
};

export function MenuCardItem<TContainerProps extends DefaultProps = DefaultProps>(props: MenuCardItemProps<TContainerProps>) {
    const {
        item, routeBuilder, hoverStyles, titleOrder, titleColorLight, titleColorDark, headerSpacing,
        shortcutSpacing, shortcutSize, shortcutSeparator, noIconIndent, sx, style, showDescription,
        subitemsDisplayMode, gridContainerProps, shortcutColumnsThreshold, SubitemsContainer, SubitemsContainerProps,
        shortcutAnchorProps, iconContainerProps, headerProps, titleProps, titleAnchorProps, noShortcutsIndicator,
        navigationMode, ...others
    } = useComponentDefaultProps('MenuCardItem', MenuCardItemDefaultProps, props as MenuCardItemResolvedProps);

    const theme = useMantineTheme();

    const shortcuts = item.subitems?.filter((s) => s.canShowAsShortcut) ?? [];

    const renderAnchor = (subitem: MenuItem) => (
        <Anchor
            {...shortcutAnchorProps}
            href={normalizeRouteURL(routeBuilder!(subitem.menuPath || ''))}
            size={shortcutSize}
        >
            {subitem.label}
        </Anchor>
    );

    // inline and custom containers: shortcuts separated by shortcutSeparator
    const renderSeparated = () => shortcuts.map((subitem, index) => (
        <Fragment key={`sh${subitem.ID}`}>
            {renderAnchor(subitem)}
            {index < shortcuts.length - 1 && shortcutSeparator}
        </Fragment>
    ));

    const renderSubitems = () => {

        if (subitemsDisplayMode === 'grid') {
            // one cell per shortcut, no separator
            return shortcutColumnsThreshold === undefined || shortcuts.length > shortcutColumnsThreshold ?
                <SimpleGrid {...gridContainerProps}>
                    {shortcuts.map((subitem) => <Fragment key={`sh${subitem.ID}`}>{renderAnchor(subitem)}</Fragment>)}
                </SimpleGrid>
                : <Stack spacing={shortcutSpacing}>
                    {shortcuts.map((subitem) => <Fragment key={`sh${subitem.ID}`}>{renderAnchor(subitem)}</Fragment>)}
                </Stack>;
        }

        if (subitemsDisplayMode === 'custom') {
            if (!SubitemsContainer) return null;
            const containerProps = {
                ...(shortcutSpacing !== undefined ? { spacing: shortcutSpacing } : {}),
                ...SubitemsContainerProps,
            };
            return <SubitemsContainer {...containerProps}>{renderSeparated()}</SubitemsContainer>;
        }

        return <Group spacing={shortcutSpacing}>{renderSeparated()}</Group>;
    };

    const hasShortcuts = shortcuts.length > 0;
    const hasDescription = !!showDescription && !!item.description;

    const itemRoute = routeBuilder!(item.menuPath || '');

    // clicks on inner links (title or shortcuts) navigate by themselves
    const handleCardClick = (event: React.MouseEvent<HTMLDivElement>) => {
        if ((event.target as HTMLElement).closest('a')) return;
        navigateToRoute(itemRoute);
    };

    const icon = hasIcon(item.icon) &&
        <Box
            {...iconContainerProps}
            className={['menu-card-item-icon', iconContainerProps?.className].filter(Boolean).join(' ')}
            sx={[{ display: 'flex', flexShrink: 0 }, ...packSx(iconContainerProps?.sx)]}
        >
            {item.icon}
        </Box>;

    const title = <Title {...titleProps} order={titleOrder} color={theme.colorScheme === 'light' ? titleColorLight : titleColorDark}>{item.label}</Title>;

    const shortcutKeys = useKeyboardShortcutKeys(item.keyboardShortcut);

    const iconAndTitle = navigationMode === 'navigateOnTitleClick' ? (
        // a single link for icon and title: it takes over the header alignment and spacing between them
        <Anchor
            {...titleAnchorProps}
            href={normalizeRouteURL(itemRoute)}
            sx={[
                (t) => ({
                    display: 'flex',
                    alignItems: headerProps?.align,
                    gap: getSize({ size: (headerProps?.spacing ?? headerSpacing)!, sizes: t.spacing }),
                    minWidth: 0,
                }),
                ...packSx(titleAnchorProps?.sx)
            ]}
        >
            {icon}
            {title}
        </Anchor>
    ) : (
        // the keyboard shortcut tooltip needs a single element for icon and title
        <Group spacing={headerProps?.spacing ?? headerSpacing} align={headerProps?.align} noWrap>
            {icon}
            {title}
        </Group>
    );

    return (
        <Card
            key={`cir${item.ID}`}
            {...others}
            data-no-shortcuts={!hasShortcuts || undefined}
            onClick={navigationMode === 'navigateOnCardClick' ? handleCardClick : undefined}
            style={navigationMode === 'navigateOnCardClick' ? { cursor: 'pointer', ...style } : style}
            sx={[{ '&:hover': hoverStyles }, ...packSx(sx)]}
        >
            <Group spacing={headerSpacing} {...headerProps}>
                {shortcutKeys ? <Tooltip label={<KeyboardShortcutLabel keys={shortcutKeys} />} withinPortal>{iconAndTitle}</Tooltip> : iconAndTitle}
                {!hasShortcuts && noShortcutsIndicator}
            </Group>
            {(hasDescription || hasShortcuts) &&
                <Stack spacing="xs" mt="xs" ml={!item.icon ? noIconIndent : undefined} >
                    {hasDescription && (
                        <Text size="sm" color="dimmed">
                            {item.description}
                        </Text>
                    )}
                    {hasShortcuts && renderSubitems()}
                </Stack>
            }
        </Card>
    )
}
