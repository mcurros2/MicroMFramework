import { Menu, ScrollArea } from "@mantine/core";
import { IconCircleCheck, IconCircleDashedCheck } from "@tabler/icons-react";
import type { GridColumn, GridSourceRecord } from "../Grid";

export interface DataGridColumnsMenuProps<T = GridSourceRecord> {
    columns?: GridColumn<T>[],
    setColumns: (columns: GridColumn<T>[]) => void,
    setOpened: (opened: boolean) => void,
}
export function DataGridColumnsMenu<T>(props: DataGridColumnsMenuProps<T>) {
    const { columns, setOpened, setColumns } = props;

    return (
        <Menu.Dropdown>
            <ScrollArea h="20rem">
                {columns?.map((column, index) => {
                    return (
                        <Menu.Item
                            key={`gridColumnsMenu-${index}`}
                            icon={column.hidden ? <IconCircleDashedCheck size="1rem" /> : <IconCircleCheck size="1rem" />}
                            onClick={(e) => {
                                setColumns(columns.map((c, i) => i === index ? { ...c, hidden: !c.hidden } : c));
                                //setOpened(false);
                            }}
                        >
                            {column.text}
                        </Menu.Item>
                    )
                })}
            </ScrollArea>
        </Menu.Dropdown>
    )
}
