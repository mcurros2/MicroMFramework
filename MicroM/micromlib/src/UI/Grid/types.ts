import type { CSSObject, MantineTheme } from "@mantine/core";
import type { ColumnDefinition, GridOptions as KDataGridOptions, SelectionSnapshot } from "kdatagrid-core";
import type { ReactNode } from "react";
import type { SQLType } from "../../client";

export type GridStylePart = "root" | "header" | "headerCell" | "row" | "cell" | "selectedRow"
    | "currentCell" | "sortIndicator" | "resizeHandle" | "checkbox" | "scrollbar";

export type GridStyles = Partial<Record<GridStylePart, CSSObject>>;

export interface GridStyleParams {
    /** Built-in theme or a CSS class applied directly to the KDataGrid root. */
    gridTheme?: "modern" | "standard" | (string & {});
    currentCellIndicator?: KDataGridOptions<unknown>["currentCellIndicator"];
    currentRowIndicator?: KDataGridOptions<unknown>["currentRowIndicator"];
    compact?: boolean;
    striped?: boolean;
    highlightOnHover?: boolean;
    columnBorders?: boolean;
    rowBorders?: boolean;
    withBorder?: boolean;
}

export interface GridAppearance extends GridStyleParams {
    /** Continue the row pattern into unused space. Defaults to "plain". */
    emptyArea?: KDataGridOptions<unknown>["emptyArea"];
    /** Default automatic width limit for columns without their own limit (20rem by default). */
    autoSizeMax?: GridColumn["autoSizeMax"];
    /** Include the first rows in display order alongside visible rows when sizing (default 100, 0 for visible only). */
    autoSizeSampleRows?: number;
    /** Override the shared MicroMGrid styles on this grid only. */
    styles?: GridStyles | ((theme: MantineTheme, params: GridStyleParams) => GridStyles);
    classNames?: { root?: string };
}

export type GridSelectionMode = 'multi' | 'single';
export type GridColumnFormat = 'url'
    | 'email'
    | 'string'
    | 'check'
    | 'image'
    | 'html' // trusted HTML only

export type GridColumnRender = (value: unknown, cellElement?: HTMLElement, record?: GridRecord, field?: string) => ReactNode

export type GridRecord = Record<string, unknown> & { recid: number }

export type GridSourceRecord = Record<string | number, unknown> | unknown[]

export type GridRecordId = string | number

export type GridSelection = GridRecord[];
export type GridDoubleClickCallback<T = GridSourceRecord> = (target: GridRow<T>) => void;
export type GridSelectionChangedCallback = (selection: GridSelection) => void;
export type GridImperative = Record<never, never>;

export interface GridRow<T> {
    row: T;
    sourceIndex: number;
}

export interface GridCell<T> extends GridRow<T> {
    field: string;
    value: unknown;
    formattedValue: string;
}

export interface GridColumn<T = GridSourceRecord> extends Pick<ColumnDefinition<T>,
    "width" | "minWidth" | "maxWidth" | "wrapMode" |
    "sortable" | "resizable" | "reorderable" | "frozen" | "comparator" | "sortValueAccessor" |
    "cellClassName" | "cellStyle" | "headerClassName" | "headerStyle"> {
    /** Stable identity across refreshes. Defaults to reading row[field]. */
    field: string;
    text: string;
    /** Cap automatic sizing in pixels or rem. Users can still drag beyond this width. */
    autoSizeMax?: number | `${number}rem`;
    format?: GridColumnFormat;
    /** @deprecated w2ui-compatible callback. Use renderCell for JSX or cellStyle for colors. */
    render?: GridColumnRender;
    hidden?: boolean;
    sqlType?: SQLType;
    valueAccessor?: (row: T) => unknown;
    formatValue?: (value: unknown, row: T) => string;
    renderCell?: (cell: GridCell<T>) => ReactNode;
    copyValue?: (cell: GridCell<T>) => string;
    /** Total width in CSS pixels. measureText includes the grid cell's padding and borders. */
    getPreferredWidth?: (cell: GridCell<T>, measureText: (text: string) => number) => number | undefined;
}

export interface GridSelectionSnapshot<T> extends SelectionSnapshot {
    /** Read only the selected records you need, in source order. */
    rows(): Iterable<GridRow<T>>;
}

export type GridColumnsOverrides<T = GridSourceRecord> = Record<string | number, Partial<GridColumn<T>>>;

export interface GridOptions<T = GridSourceRecord> extends GridAppearance {
    rows?: readonly T[];
    columns?: readonly GridColumn<T>[];
    columnsOverrides?: GridColumnsOverrides<T>;
    rowHeight?: number;
    /** @deprecated Use striped. */
    stripped?: boolean;
    gridHeight?: string | number;
    minRowHeight?: number;
    selectionMode?: "single" | "multi";
    showSelectCheckbox?: boolean;
    autoSelectFirstRow?: boolean;
    preserveSelection?: boolean;
    autoSizeColumnsOnLoad?: boolean;
    timeZoneOffset?: number;
    /** Replace selection when this array changes. Indices refer to rows, independent of sorting. */
    selectedIndices?: readonly number[];
    /** @deprecated Creates a w2ui-style array. Prefer onSelectionSnapshot. */
    onSelectionChanged?: GridSelectionChangedCallback;
    onSelectionSnapshot?: (selection: GridSelectionSnapshot<T>) => void;
    onDoubleClick?: GridDoubleClickCallback<T>;
}
