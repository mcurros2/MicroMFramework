import { useComponentDefaultProps } from "@mantine/core";
import type { ReactNode } from "react";
import { useEffect, useMemo } from "react";
import { MicroMClient } from "../../../client/MicromClient";
import { getMainMenuId } from "../../Menu/getMainMenuId";
import { MenuContentResult } from "../../Menu/useMenuContent";
import { parseMenuRoute } from "../../Router/MenuRoute";
import { useMicroMRouter } from "../../Router/useMicroMRouter";
import type { APPMenuConfigProps } from "../APPMenuConfigProps";
import { MenuCardPanel } from "../MenuCardPanel/MenuCardPanel";

export interface MenuRouteHostProps {
    client: MicroMClient;
    menuConfig: Record<string, APPMenuConfigProps>;
    menus: Record<string, MenuContentResult>;
    /** Root item to open when the router starts at the home alias (/). */
    initialMenuItemId?: string;
    emptyNodeMessage?: ReactNode;
    defaultLoadingComponent?: ReactNode;
    renderBreadcrumbs?: boolean;
}

export const MenuRouteHostDefaultProps: Partial<MenuRouteHostProps> = { renderBreadcrumbs: true };

export function MenuRouteHost(props: MenuRouteHostProps) {
    const { client, menuConfig, menus, initialMenuItemId, emptyNodeMessage, defaultLoadingComponent, renderBreadcrumbs } =
        useComponentDefaultProps('MenuRouteHost', MenuRouteHostDefaultProps, props);

    const { path, route, navigate, navigationState } = useMicroMRouter();
    const menuRoute = useMemo(() => parseMenuRoute(route), [route]);

    const mainMenuId = useMemo(() => getMainMenuId(menuConfig), [menuConfig]);
    const isHomeAlias = path === "/";
    const initialMenuPath = isHomeAlias && !navigationState.navigated && initialMenuItemId
        ? menus[mainMenuId]?.items.find(item => item.ID === initialMenuItemId)?.menuPath
        : undefined;
    const homeTarget = initialMenuPath || `/${mainMenuId}`;

    useEffect(() => {
        if (isHomeAlias) navigate(homeTarget);
    }, [isHomeAlias, navigate, homeTarget]);

    if (isHomeAlias) return null;
    if (!menuRoute) return <>{emptyNodeMessage}</>;

    const menu = menus[menuRoute.menuId];
    const config = menuConfig[menuRoute.menuId];
    if (!menu || !config) return <>{emptyNodeMessage}</>;

    const hostProps = {
        client,
        mainMenuId,
        menuId: menuRoute.menuId,
        menu,
        menus,
        emptyNodeMessage,
        defaultLoadingComponent,
        renderBreadcrumbs
    };

    const HostPanel = config.hostPanel!;

    return (
        <>
            {config.hostPanel ? <HostPanel {...hostProps} /> : null}
            {!config.hostPanel &&
                <MenuCardPanel
                    menuId={hostProps.menuId}
                    menu={hostProps.menu}
                    emptyNodeMessage={hostProps.emptyNodeMessage}
                    defaultLoadingComponent={hostProps.defaultLoadingComponent}
                    renderBreadcrumbs={hostProps.renderBreadcrumbs}
                />
            }
        </>
    );
}
