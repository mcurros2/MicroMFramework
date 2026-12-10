# Grids in MicroM

Use **DataGrid** for an entity view with search, filters, export and actions. Use **Grid** when the application already owns the rows. [Migrating an existing screen?](grid-migration.md)

## Entity views

```tsx
import { DataGrid, type GridColumnsOverrides, type ValuesRecord } from "@mcurros2/microm";

const columns: GridColumnsOverrides<ValuesRecord> = {
    0: { hidden: true },
    1: { text: "Customer", frozen: true, wrapMode: "word" },
    2: {
        text: "Active",
        renderCell: ({ value }) => <strong>{value ? "Yes" : "No"}</strong>,
        copyValue: ({ value }) => value ? "Yes" : "No",
        getPreferredWidth: () => 100,
    },
};

// Inside a screen with a customers entity
<DataGrid entity={customers} viewName="customers" formMode="edit"
    columnsOverrides={columns} initialSelectRowsToggle compact
    onSelectionSnapshot={selection => console.log(selection.count)}
    doubleClickAction={({ row }) => console.log(row[0])}
/>
```

The selection checkbox stays on the left whenever it is shown. Use [`frozen: true`](https://github.com/KirillBorounovUAI/KDataGrid/blob/v0.7.0/docs/src/content/docs/guias/ancho-orden-autosize.mdx#congelar-columnas) in a column or override to keep other fields beside it. On narrow screens the grid temporarily releases columns from the right, keeping the checkbox fixed as long as space allows.

Override keys are zero-based positions in the query result, even after hiding or moving columns. Hidden values remain available for actions. To share a definition, set `gridColumnsOverrides: theme => columns` on the entity view. Screen overrides take precedence as a set. The column menu can override initial visibility.

Use `doubleClickAction="edit"`, `"view"`, `"none"` or a callback. Built-in actions use the view's key mappings. Page, form, panel and filtered variants accept the same grid options.

## Local rows

```tsx
import { Grid } from "@mcurros2/microm";

<Grid gridHeight="24rem" autoSizeMax="24rem" showSelectCheckbox
    rows={products}
    columns={[
        { field: "name", text: "Product", wrapMode: "word", autoSizeMax: 480 },
        { field: "price", text: "Price", sqlType: "money" },
    ]}
    onDoubleClick={({ row }) => openProduct(row)}
/>
```

Keep the rows reference stable until the data changes. Each column needs a unique, stable `field`. For computed values supply `valueAccessor`. Array rows use fields such as `"0"` and `"1"`. Keep column definitions stable when possible. Changing structural options can recreate the grid.

## Values, sorting and widths

- `value` is the original cell value. `formattedValue` is display text. Entity views supply SQL types and the client time zone. For local rows use `sqlType` and `timeZoneOffset` when needed. Override text with `formatValue`.
- `renderCell` receives both values, the original `row`, `field` and `sourceIndex`. Return React content. Keep durable state outside virtualized cells.
- Sorting uses the underlying value, SQL conversion and locale-aware text comparison. Empty values sort last. Use `sortValueAccessor` or a row `comparator` for other rules.
- Automatic sizing and double-click measure headers, visible rows and the first 100 rows in display order. Set `autoSizeSampleRows` on the grid or in the theme to change the sample. Use `0` for visible rows only. Scrolling keeps the current widths.
- Use `width` for a starting width or `getPreferredWidth` for the total width of custom content, including padding and borders. Disable automatic sizing with `autoSizeColumnsOnLoad={false}`.
- `autoSizeMax` limits automatic sizing. Use pixels (`320`) or rem (`"20rem"`, the default). MicroM converts rem using the root font size when it builds the columns. The grid checks `columnsOverrides` first, then the column definition, the grid prop and finally the [theme default](#set-application-defaults). Users can drag past this limit and keep their width across refreshes. Use `maxWidth` to limit manual resizing too.
- Ctrl+C or Cmd+C copies visible data columns with headers, including selected rows outside the viewport. Use `copyValue` to supply text for icons, links or badges. For untrusted data, consider how your spreadsheet handles formulas.

### Custom cells

Use `cellStyle` for colors and emphasis. It works with the default text renderer and avoids mounting a React component just to style a cell. Use `renderCell` for interactive or structured content. Both can coexist with historical `render` callbacks in other columns.

Automatic sizing uses the formatted text as an estimate for React cells. For an icon or a badge, call `measureText` and add the space inside your component. The helper already includes the grid padding and borders. Returning `undefined` skips that cell. The default automatic limit is 20 rem. A manual resize can exceed it.

```tsx
const warning: GridColumn<{ message: string }> = {
    field: "message", text: "Warning",
    renderCell: ({ formattedValue }) => formattedValue && (
        <span title={formattedValue} style={{ display: "flex", gap: 8 }}>
            <span style={{ flex: "0 0 20px" }}>!</span>
            <span style={{ overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis" }}>
                {formattedValue}
            </span>
        </span>
    ),
    getPreferredWidth: ({ formattedValue }, measureText) =>
        formattedValue ? measureText(formattedValue) + 28 : undefined,
};
```

## Selection

`onSelectionSnapshot` receives a snapshot. Read `count` or `isSelected(index)` directly. Iterate `sourceIndices()` or `rows()` when needed. Each row entry has `row` and `sourceIndex`. Entity selections also expose `keys()`, including compound keys.

By default a refresh keeps valid selections and the current cell. The grid tracks the row by source index and the column by `field`, even after sorting or moving columns. If the row disappears, the cursor falls back to the first selected source row. If the column disappears or becomes hidden, it uses the first visible column. The grid keeps the previous scroll position where possible and scrolls just enough to show the cell.

Set `preserveSelection={false}` to start over on refresh. Set `autoSelectFirstRow={false}` to leave the selection empty when no selected rows remain. A new query can return different entities at the same positions. Use keys to track identity across results.

Use Ctrl+A or Cmd+A to select all rows in a multi-select grid. Ctrl+click or Cmd+click on another header adds a sort key.

For local grids, pass a new `selectedIndices` array to apply an external selection. Use `selectionMode="single"` to limit selection to one row.

### Maps

`DataMap` and each view in `MultiDataMap` keep their own marker order. Removing a selection preserves the order of the remaining markers. Newly selected rows are appended in display order. Actions use that order. The public selection snapshot always uses source order.

## Themes

Both built-in themes use Mantine's font family, primary color and light or dark scheme. The default `modern` theme also uses the default radius and the `sm` font size for both data and headers. Set `gridTheme="standard"` to keep KDataGrid's base sizing and palette. A custom theme controls its own fonts and accent.

### Set application defaults

Add `MicroMGrid` to your Mantine theme once. This key covers local grids, entity grids and maps. Mantine's layout `Grid` keeps its own settings.

```tsx
<MantineProvider theme={{
    components: {
        MicroMGrid: {
            defaultProps: {
                compact: true,
                autoSizeMax: "20rem",
                autoSizeSampleRows: 100,
                striped: true,
                emptyArea: "rows",
                columnBorders: true,
                rowBorders: false,
                currentCellIndicator: "keyboard",
                currentRowIndicator: "auto",
            },
        },
    },
}}>
    {children}
</MantineProvider>
```

- `compact` reduces padding and leaves a little more space above and below header text. Wrapped content can still make a row taller.
- `emptyArea: "rows"` continues the stripes and dividers below the data and extends each row to the right edge. The extra space contains no records. The default is `"plain"`.
- `striped` tints alternate rows. Override the tint with `--kdg-row-alternate-bg`. Use `false` for a uniform surface or omit the prop to follow the grid theme.
- `columnBorders` shows one vertical divider per column. With `false`, a short mark identifies resizable headers. Drag either mark to resize.
- `rowBorders` controls horizontal lines between rows. Set it to `false` to hide them, `true` to show them, or omit it to keep the theme default. The header separator stays visible.
- Hover highlights sortable or reorderable headers. Set `--kdg-header-hover-bg` in `styles.root` to a translucent color, or use `transparent` to disable the highlight.
- Both [position indicators](https://github.com/KirillBorounovUAI/KDataGrid/blob/v0.7.0/docs/src/content/docs/estilos/seleccion-celda-actual-y-foco.mdx) default to `"always"`. Use `"never"` to hide either one. The example shows the cell outline during keyboard navigation and hides the row marker when the two overlap. Selection stays visible.

If your app already exposes a CSS color that follows the active scheme, use `styles: { root: { "--kdg-accent-color": "var(--brand-color)" } }`. The accent colors focus, selection, sorting and checkboxes. Set `--kdg-row-selected-bg` to choose a separate selection background.

### Customize one grid

Explicit props override application defaults. Local `styles` take precedence over shared styles for the same rule. Both accept an object or a function of the Mantine theme and grid appearance settings.

```tsx
<Grid rows={rows} columns={columns} compact={false}
    styles={{ headerCell: { fontWeight: 700 }, currentCell: { outlineWidth: 3 } }}
/>
```

Available parts are `root`, `header`, `headerCell`, `row`, `cell`, `selectedRow`, `currentCell`, `sortIndicator`, `resizeHandle`, `checkbox` and `scrollbar`. Use `selectedRow` for the cells that paint the selection and `scrollbar` for the vertical track.

Set the [vertical scrollbar variables](https://github.com/KirillBorounovUAI/KDataGrid/blob/v0.7.0/docs/src/content/docs/estilos/encabezados-bordes-y-densidad.mdx#barra-de-desplazamiento-vertical) in `styles.root` to match your application. The horizontal scrollbar uses the browser and page styles.

For CSS Modules, pass `classNames={{ root: classes.orders }}` or set `MicroMGrid.classNames.root` globally. Target the [public KDataGrid selectors](https://github.com/KirillBorounovUAI/KDataGrid/blob/v0.7.0/docs/src/content/docs/estilos/encabezados-bordes-y-densidad.mdx) inside that class.

```css
.orders:global(.kdg-root) :global(.kdg-header-cell) { font-weight: 700; }
```

For a complete custom theme, import the CSS from the KDataGrid theme builder once and pass its class name as `gridTheme`.

## KDataGrid reference

[Open the KDataGrid manual locally](https://github.com/KirillBorounovUAI/KDataGrid#readme) for interactive examples and the theme builder. The underlying engine also documents [column sizing](https://github.com/KirillBorounovUAI/KDataGrid/blob/v0.7.0/docs/src/content/docs/guias/ancho-orden-autosize.mdx), [navigation](https://github.com/KirillBorounovUAI/KDataGrid/blob/v0.7.0/docs/src/content/docs/guias/navegacion-y-geometria.mdx) and [theme examples](https://github.com/KirillBorounovUAI/KDataGrid/blob/v0.7.0/docs/src/content/docs/estilos/temas-de-ejemplo.mdx). MicroM exposes the options described above through its own components.
