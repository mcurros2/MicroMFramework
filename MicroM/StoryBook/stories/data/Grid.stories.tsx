import { Badge, Button, Group, MantineProvider, Stack, Switch, Text } from "@mantine/core";
import { DataGrid, Grid, type GridColumn } from "@mcurros2/microm";
import type { Meta, StoryObj } from "@storybook/react-vite";
import { StrictMode, useState } from "react";
import { expect, userEvent, waitFor, within } from "storybook/test";
import { Customers, Provinces } from "../mocks/entities";
import { createMockClient } from "../mocks/mockClient";

export default { title: "MicroM/Data/Grid" } satisfies Meta;
type Story = StoryObj;

const projects = [
    { id: 31, name: "Warehouse", active: true },
    { id: 82, name: "Accounts", active: false },
    { id: 46, name: "Orders", active: true },
];
const columns: GridColumn<typeof projects[number]>[] = [
    { field: "id", text: "ID", hidden: true },
    { field: "name", text: "Project", width: 220 },
    {
        field: "active", text: "Status",
        renderCell: ({ value }) => <Badge color={value ? "green" : "gray"}>{value ? "Active" : "Paused"}</Badge>,
        copyValue: ({ value }) => value ? "Active" : "Paused",
        getPreferredWidth: () => 100,
    },
];

function Projects() {
    const [rows, setRows] = useState(projects);
    const [compact, setCompact] = useState(false);
    const [selection, setSelection] = useState("");
    const [opened, setOpened] = useState("");
    return <Stack>
        <Group>
            <Switch label="Compact" checked={compact} onChange={e => setCompact(e.currentTarget.checked)} />
            <Button onClick={() => setRows(rows.map(row => ({ ...row })))}>Refresh</Button>
            <Text>Selected IDs: {selection}</Text>
            <Text>Opened ID: {opened}</Text>
        </Group>
        <Grid rows={rows} columns={columns} gridHeight={220} compact={compact} showSelectCheckbox
            onSelectionSnapshot={s => setSelection(Array.from(s.rows(), x => x.row.id).join(", "))}
            onDoubleClick={({ row }) => setOpened(String(row.id))} />
    </Stack>;
}

export const ApplicationColor: Story = {
    render: () => <MantineProvider inherit theme={{
        components: {
            MicroMGrid: {
                defaultProps: { compact: true },
                classNames: { root: "project-grid" },
                styles: theme => ({
                    root: { "--kdg-accent-color": theme.colors[theme.primaryColor][theme.colorScheme === "dark" ? 3 : 6] },
                    headerCell: { fontWeight: 600 },
                }),
            },
        },
    }}>
        <Grid rows={projects} columns={columns} gridHeight={200} showSelectCheckbox
            classNames={{ root: "project-list" }} styles={{ headerCell: { fontWeight: 700 } }} />
    </MantineProvider>,
    play: async ({ canvasElement }) => {
        const screen = within(canvasElement);
        await userEvent.click(await screen.findByText("Accounts"));
        const root = canvasElement.querySelector(".kdg-root.project-grid.project-list")!;
        const header = root.querySelector(".kdg-header-cell")!;
        await expect(getComputedStyle(header).fontWeight).toBe("700");
        const current = root.querySelector(".kdg-cell-current")!;
        const checkbox = root.querySelector(".kdg-selection-checkbox")!;
        await expect(getComputedStyle(root).getPropertyValue("--kdg-accent-color").trim()).toBeTruthy();
        await expect(getComputedStyle(current).outlineColor).toBe(getComputedStyle(checkbox).accentColor);
    },
};

export const LocalRows: Story = {
    render: () => <StrictMode><Projects /></StrictMode>,
    play: async ({ canvasElement }) => {
        const screen = within(canvasElement);
        await userEvent.click(await screen.findByText("Project"));
        await userEvent.dblClick(screen.getByText("Accounts"));
        await expect(screen.getByText("Opened ID: 82")).toBeVisible();
        await userEvent.click(screen.getByText("Refresh"));
        await expect(canvasElement.querySelector(".kdg-cell-current")).toHaveTextContent("Accounts");
        await userEvent.click(screen.getByLabelText("Compact"));
        await expect(canvasElement.querySelector(".kdg-cell-current")).toHaveTextContent("Accounts");
        await expect(await screen.findByText("Accounts")).toBeVisible();
        await expect(screen.getByText("Selected IDs: 82")).toBeVisible();

        const clipboardData = new DataTransfer();
        screen.getByText("Accounts").dispatchEvent(new ClipboardEvent("copy", { bubbles: true, cancelable: true, clipboardData }));
        await expect(clipboardData.getData("text/plain")).toBe("Project\tStatus\r\nAccounts\tPaused");
    },
};

function RefreshProjects() {
    const [rows, setRows] = useState(projects);
    const [hideId, setHideId] = useState(false);
    const [preserve, setPreserve] = useState(true);
    return <Stack>
        <Group>
            <Button onClick={() => setRows([...rows])}>Refresh</Button>
            <Button onClick={() => setRows(rows.slice(0, -1))}>Remove last project</Button>
            <Button onClick={() => { setHideId(true); setRows([...rows]); }}>Refresh without ID</Button>
            <Switch label="Preserve selection" checked={preserve} onChange={e => setPreserve(e.currentTarget.checked)} />
        </Group>
        <Grid rows={rows} gridHeight={180} preserveSelection={preserve}
            columns={[{ field: "name", text: "Project" }, { field: "id", text: "ID", hidden: hideId }]} />
    </Stack>;
}

export const RefreshPosition: Story = {
    render: () => <RefreshProjects />,
    play: async ({ canvasElement }) => {
        const screen = within(canvasElement);
        const user = userEvent.setup();
        const current = () => canvasElement.querySelector(".kdg-cell-current");
        await user.click(await screen.findByText("Project"));
        await user.click(screen.getByText("31"));
        await user.keyboard("{Control>}");
        await user.click(screen.getByText("46"));
        await user.keyboard("{/Control}");
        await user.click(screen.getByText("Refresh"));
        await expect(canvasElement.querySelectorAll(".kdg-row-selected")).toHaveLength(2);
        await expect(current()).toHaveTextContent("46");
        await user.click(screen.getByText("Remove last project"));
        await expect(current()).toHaveTextContent("31");
        await user.click(screen.getByText("Refresh without ID"));
        await expect(current()).toHaveTextContent("Warehouse");
        await user.click(screen.getByLabelText("Preserve selection"));
        await user.click(screen.getByText("Accounts"));
        await user.click(screen.getByText("Refresh"));
        await expect(current()).toHaveTextContent("Warehouse");
    },
};

const notes = [
    { project: "Warehouse", note: "Confirm delivery dates with purchasing and update the receiving schedule." },
    { project: "Accounts", note: "Review the outstanding invoices before the next monthly closing." },
];

function WideNotes() {
    const [rows, setRows] = useState(notes);
    const [width, setWidth] = useState(640);
    return <Stack maw={360}>
        <Group>
            <Button onClick={() => setRows([...rows])}>Refresh</Button>
            <Button onClick={() => { setWidth(260); setRows([...rows]); }}>Narrow notes</Button>
        </Group>
        <Grid rows={rows} gridHeight={165} autoSizeColumnsOnLoad={false}
            columns={[{ field: "project", text: "Project", width: 150 }, { field: "note", text: "Notes", width }]} />
    </Stack>;
}

export const WideColumn: Story = {
    render: () => <WideNotes />,
    play: async ({ canvasElement }) => {
        const screen = within(canvasElement);
        const note = await screen.findByText(notes[1].note);
        await userEvent.click(note);
        note.scrollIntoView({ inline: "center", block: "nearest" });
        // The header follows the scroll event asynchronously. Measure the cell itself.
        const current = () => canvasElement.querySelector(".kdg-cell-current")!;
        const left = current().getBoundingClientRect().left;
        await userEvent.click(screen.getByText("Refresh"));
        await expect(current()).toHaveTextContent(notes[1].note);
        await expect(current().getBoundingClientRect().left).toBeCloseTo(left);

        // Once the column fits, even a partially visible cell should be shown in full.
        await userEvent.click(screen.getByText("Narrow notes"));
        const edge = canvasElement.querySelector(".kdg-header-spacer")!.getBoundingClientRect().left;
        await expect(current()).toHaveTextContent(notes[1].note);
        await expect(current().getBoundingClientRect().right).toBeLessThanOrEqual(edge + 1);
    },
};

const manyRows = Array.from({ length: 10000 }, (_, id) => ({ id, amount: 10000 - id }));

export const CopyBeyondViewport: Story = {
    render: () => <Grid rows={manyRows} gridHeight={200} showSelectCheckbox
        columns={[
            { field: "id", text: "ID", hidden: true },
            { field: "amount", text: "Amount", copyValue: ({ value }) => "USD " + value },
        ]} />,
    play: async ({ canvasElement }) => {
        const screen = within(canvasElement);
        await userEvent.click(await screen.findByText("Amount"));
        await userEvent.click(screen.getByText("1"));
        await userEvent.keyboard("{Control>}a{/Control}");
        const data = new DataTransfer();
        screen.getByText("1").dispatchEvent(new ClipboardEvent("copy", { bubbles: true, cancelable: true, clipboardData: data }));
        const lines = data.getData("text/plain").split(/\r?\n/);
        await expect(lines).toHaveLength(manyRows.length + 1);
        await expect(lines.slice(0, 3)).toEqual(["Amount", "USD 1", "USD 2"]);
        await expect(lines[lines.length - 1]).toBe("USD 10000");
    },
};

function CustomerView() {
    const [entity] = useState(() => new Customers(createMockClient()));
    const [key, setKey] = useState("");
    return <Stack>
        <Text>First selected customer ID: {key}</Text>
        <DataGrid entity={entity} viewName="cus_brwStandard" formMode="edit" gridHeight="25rem"
            initialSelectRowsToggle initialHiddenColumns={[0]}
            columnsOverrides={{ 1: { text: "Customer", renderCell: ({ formattedValue }) => <strong>{formattedValue}</strong> } }}
            onSelectionSnapshot={selection => {
                const first = selection.keys()[Symbol.iterator]().next();
                setKey(first.done ? "" : String(first.value.c_customer_id));
            }} />
    </Stack>;
}

export const EntityView: Story = { render: () => <CustomerView /> };

const oldRows = [[42, true], [77, false], [93, true]];
function ControlledSelection() {
    const [rows, setRows] = useState(oldRows);
    const [selected, setSelected] = useState<number[]>([]);
    return <Stack>
        <Button onClick={() => setSelected([0, 2])}>Select two rows</Button>
        <Button onClick={() => setRows([...rows])}>Refresh</Button>
        <Text>Source indices: {selected.join(", ")}</Text>
        <Grid rows={rows} gridHeight={220} selectedIndices={selected}
            onSelectionSnapshot={s => setSelected(Array.from(s.sourceIndices()))}
            columns={[{ field: "0", text: "ID" }, {
                field: "1", text: "Access",
                render: (value, element, row) => element?.isConnected && <b>{String(row?.[0])} {value === "true" ? "granted" : "denied"}</b>,
            }]} />
    </Stack>;
}

export const ControlledIndices: Story = {
    render: () => <ControlledSelection />,
    play: async ({ canvasElement }) => {
        const screen = within(canvasElement);
        await userEvent.click(await screen.findByText("Select two rows"));
        await expect(await screen.findByText("Source indices: 0, 2")).toBeVisible();
        await userEvent.click(screen.getByText("77 denied"));
        await expect(await screen.findByText("Source indices: 1")).toBeVisible();
        await userEvent.click(screen.getByText("Refresh"));
        await expect(canvasElement.querySelector(".kdg-cell-current")).toHaveTextContent("77 denied");
    },
};

function ProvinceView() {
    const [entity] = useState(() => {
        const provinces = new Provinces(createMockClient());
        // Exercise the compound extractor in isolation, with all key columns hidden.
        const view = provinces.def.views.prv_brwStandard;
        Object.assign(view, { keyMappings: {} });
        return provinces;
    });
    const [key, setKey] = useState("");
    return <Stack>
        <Text>Province key: {key}</Text>
        <DataGrid entity={entity} viewName="prv_brwStandard" initialHiddenColumns={[0, 1, 2]}
            gridHeight={250} showActionsToolbar={false} showToolbar={false}
            onSelectionSnapshot={selection => {
                const [first] = selection.keys();
                setKey(first ? first.c_country_id + "/" + first.c_province_id : "");
            }} />
    </Stack>;
}

export const HiddenCompoundKey: Story = {
    render: () => <ProvinceView />,
    play: async ({ canvasElement }) => {
        const screen = within(canvasElement);
        await userEvent.click(await screen.findByText("Cordoba"));
        await expect(await screen.findByText("Province key: AR/CB")).toBeVisible();
    },
};

export const SizingAndColors: Story = {
    render: () => <Grid rows={[["Short"], ["A longer warning with an icon"], [""]]} gridHeight={200}
        autoSelectFirstRow={false}
        columns={[
            {
                field: "0", text: "Legacy",
                render: (value, host) => {
                    if (host) host.style.backgroundColor = value ? "" : "gold";
                    return String(value);
                },
            },
            {
                field: "warning", text: "Warning", valueAccessor: row => row[0], autoSizeMax: 210,
                renderCell: ({ formattedValue }) => formattedValue && <span>! {formattedValue}</span>,
                getPreferredWidth: ({ formattedValue }, measureText) =>
                    formattedValue ? measureText(formattedValue) + 25 : undefined,
            },
        ]} />,
    play: async ({ canvasElement }) => {
        // React portals can commit after the grid has created its empty cells.
        await waitFor(() => {
            const headers = canvasElement.querySelectorAll<HTMLElement>(".kdg-header-cell");
            expect(headers[0]?.offsetWidth).toBeGreaterThan(140);
            expect(headers[1]?.offsetWidth).toBe(210);
            const blank = canvasElement.querySelectorAll(".kdg-row")[2]?.querySelector(".kdg-cell");
            expect(blank && getComputedStyle(blank).backgroundColor).toBe("rgb(255, 215, 0)");
        });
    },
};
