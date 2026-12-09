import { useComponentDefaultProps } from "@mantine/core";
import { type ForwardedRef, forwardRef, type ReactElement, type RefAttributes, useImperativeHandle, useMemo } from "react";
import { legacySelection, prepareColumn } from "./compatibility";
import { GridSurface } from "./GridSurface";
import type { GridSelectionHandler } from "./selection";
import type { GridColumn, GridImperative, GridOptions, GridSourceRecord } from "./types";

export const DefaultGridProps: Partial<GridOptions> = {
    gridHeight: "50vh",
    selectionMode: "multi",
    autoSelectFirstRow: true,
    preserveSelection: true,
    showSelectCheckbox: false,
    autoSizeColumnsOnLoad: true,
}

export const DefaultGridColumnProps: Partial<GridColumn> = {
    hidden: false,
    format: "string",
    autoSizeMax: "20rem",
}

const empty: never[] = [];

export const Grid = forwardRef(function Grid<T>(input: GridOptions<T>, ref: ForwardedRef<GridImperative>) {
    useImperativeHandle(ref, () => ({}), []);
    return <GridControl {...input} />;
}) as <T = GridSourceRecord>(props: GridOptions<T> & RefAttributes<GridImperative>) => ReactElement;

// Entity grids also need the display order for actions and historical callbacks.
export function GridControl<T>(input: GridOptions<T> & { onGridSelection?: GridSelectionHandler<T> }) {
    const options = useComponentDefaultProps("Grid", DefaultGridProps as Partial<GridOptions<T>>, input);
    const { columns = empty, rows = empty, columnsOverrides, onSelectionChanged } = options;

    // Mantine's layout Grid shares this key. Only take styles from explicit
    // props and the MicroMGrid theme, as in the original w2ui adapter.
    const surface = useComponentDefaultProps("MicroMGrid", { gridTheme: "modern", compact: false }, {
        ...options, styles: input.styles, classNames: input.classNames,
        minRowHeight: options.minRowHeight ?? options.rowHeight,
        striped: options.striped ?? options.stripped,
    });
    const autoSizeMax = surface.autoSizeMax ?? DefaultGridColumnProps.autoSizeMax;
    const effective = useMemo(() => columns.map(column => {
        const override = columnsOverrides?.[column.field];
        return {
            ...DefaultGridColumnProps as Partial<GridColumn<T>>, ...column, ...override,
            autoSizeMax: override?.autoSizeMax ?? column.autoSizeMax ?? autoSizeMax,
        };
    }), [columns, columnsOverrides, autoSizeMax]);
    const definitions = useMemo(() => effective.map(column => prepareColumn(column, effective)), [effective]);

    return <GridSurface<T> {...surface} rows={rows} columns={definitions}
        onGridSelection={onSelectionChanged ? (selection, ordered) => {
            input.onGridSelection?.(selection, ordered);
            onSelectionChanged(legacySelection(rows, ordered(), effective));
        } : input.onGridSelection}
    />;
}
