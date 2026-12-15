import { ActionIcon, AppShell, Burger, Button, Center, Group, Header, MediaQuery, Navbar, Stack, Text, Title, useMantineColorScheme, useMantineTheme } from "@mantine/core";
import { SpotlightProvider } from "@mantine/spotlight";
import { GroupedSpotlight, MenuCardNavBarPanel, MenuNavBarPanel, MenuRouteHost, useMenuContent } from "@mcurros2/microm";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { IconLayoutGrid, IconMoonStars, IconSearch, IconSun } from "@tabler/icons-react";
import { ReactNode, useMemo, useState } from "react";
import { createMockClient } from "../mocks/mockClient";
import { cardMenus, navbarMenus } from "./menus";

function ColorSchemeToggle() {
    const { colorScheme, toggleColorScheme } = useMantineColorScheme();
    return (
        <ActionIcon variant="default" onClick={() => toggleColorScheme()} size={30} title="Toggle color scheme">
            {colorScheme === "dark" ? <IconSun size="1rem" /> : <IconMoonStars size="1rem" />}
        </ActionIcon>
    );
}

function LoggedOut({ onLogin }: { onLogin: () => void }) {
    return (
        <Center h="60vh">
            <Stack align="center">
                <Text>You are logged out.</Text>
                <Button onClick={onLogin}>Log in again</Button>
            </Stack>
        </Center>
    );
}

function NavbarApp() {
    const client = useMemo(() => createMockClient(), []);
    const theme = useMantineTheme();
    const [content, setContent] = useState<ReactNode>(null);
    const [opened, setOpened] = useState(false);
    const [isLoggedIn, setIsLoggedIn] = useState<boolean | undefined>(true);

    const { mainMenu } = useMenuContent({
        menus: navbarMenus, client, setContent, setOpened, isLoggedIn, setIsLoggedIn, enableMenuSecurity: false,
    });

    return (
        <SpotlightProvider actions={mainMenu.actions} searchIcon={<IconSearch size="1.2rem" />} nothingFoundMessage="No results" searchPlaceholder="Search menu...">
            <AppShell
                padding="md"
                navbarOffsetBreakpoint="sm"
                navbar={
                    <Navbar width={{ sm: 260 }} p="xs" hiddenBreakpoint="sm" hidden={!opened}>
                        <MenuNavBarPanel menuItems={mainMenu.items} setContent={setContent} setOpened={setOpened}
                            activeIDState={mainMenu.activeIDState} subitemActiveIDState={mainMenu.subitemActiveIDState} />
                    </Navbar>
                }
                header={
                    <Header height={56} px="md">
                        <Group h="100%" position="apart">
                            <Group>
                                <MediaQuery largerThan="sm" styles={{ display: "none" }}>
                                    <Burger opened={opened} onClick={() => setOpened(o => !o)} size="sm" />
                                </MediaQuery>
                                <Title order={4}>Sample app</Title>
                                <Text size="xs" color="dimmed">MenuNavBarPanel + useMenuContent</Text>
                            </Group>
                            <ColorSchemeToggle />
                        </Group>
                    </Header>
                }
                styles={{ main: { backgroundColor: theme.colorScheme === "dark" ? theme.colors.dark[8] : theme.colors.gray[0] } }}
            >
                {isLoggedIn ? content : <LoggedOut onLogin={() => setIsLoggedIn(true)} />}
            </AppShell>
        </SpotlightProvider>
    );
}

interface CardsAppOptions {
    showMenu?: boolean;
    showHome?: boolean;
    showSearch?: boolean;
    initialMenuItemId?: string;
}

function CardsApp({ mode, showMenu = true, showHome = true, showSearch = true, initialMenuItemId }: CardsAppOptions & { mode: "icons" | "text" }) {
    const client = useMemo(() => createMockClient(), []);
    const theme = useMantineTheme();
    const [, setContent] = useState<ReactNode>(null);
    const [, setOpened] = useState(false);
    const [isLoggedIn, setIsLoggedIn] = useState<boolean | undefined>(true);

    const { menus, mainMenuId, mainMenu } = useMenuContent({
        menus: cardMenus, client, setContent, setOpened, isLoggedIn, setIsLoggedIn, enableMenuSecurity: false,
    });

    return (
        <GroupedSpotlight actions={mainMenu.actions} shortcut={showMenu ? "mod + K" : null}
            searchIcon={<IconSearch size="1.2rem" />} nothingFoundMessage="No results" searchPlaceholder="Search menu...">
            <AppShell
                padding="md"
                navbar={showMenu ? <MenuCardNavBarPanel mode={mode} isLoggedIn={isLoggedIn} rootItems={mainMenu.items}
                    homeMenuId={showHome ? mainMenuId : undefined} showSearch={showSearch}
                    Logo={<IconLayoutGrid size="1.6rem" />} logoTooltip="Sample app" /> : undefined}
                header={
                    <Header height={56} px="md">
                        <Group h="100%" position="apart">
                            <Group>
                                <Title order={4}>Sample app</Title>
                                <Text size="xs" color="dimmed">MenuRouteHost + MenuCardNavBarPanel</Text>
                            </Group>
                            <ColorSchemeToggle />
                        </Group>
                    </Header>
                }
                styles={{ main: { backgroundColor: theme.colorScheme === "dark" ? theme.colors.dark[8] : theme.colors.gray[0] } }}
            >
                <MenuRouteHost client={client} menuConfig={cardMenus} menus={menus} initialMenuItemId={initialMenuItemId}
                    emptyNodeMessage={<Text color="dimmed">Nothing here.</Text>} />
            </AppShell>
        </GroupedSpotlight>
    );
}

const meta = {
    title: "MicroM/Sample apps",
    parameters: { layout: "fullscreen", controls: { disable: true } },
} satisfies Meta;

export default meta;
type Story = StoryObj<typeof meta>;

export const NavbarMenu: Story = {
    name: "Navbar menu",
    render: () => <NavbarApp />,
    parameters: { microm: { initialRoute: "/main/home" } },
};

export const MenuCards: StoryObj<CardsAppOptions> = {
    name: "Menu cards (icons)",
    render: args => <CardsApp {...args} mode="icons" />,
    args: { showMenu: true, showHome: true, showSearch: true, initialMenuItemId: "sales" },
    parameters: { controls: { disable: false }, microm: { initialRoute: "/" } },
};

export const MenuCardsText: StoryObj<CardsAppOptions> = {
    name: "Menu cards (text)",
    render: args => <CardsApp {...args} mode="text" />,
    args: { ...MenuCards.args },
    parameters: MenuCards.parameters,
};
