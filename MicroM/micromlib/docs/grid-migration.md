# Upgrade a MicroM grid from w2ui

Keep your component names, imports, entity views and Mantine defaults. Update `@mcurros2/microm` normally. npm installs KDataGrid.

## Check these three cases

| If you use | Change |
| --- | --- |
| A double-click callback that reads its argument | Read `{ row, sourceIndex }`. The former numeric ID was `sourceIndex + 1`. Built-in actions and callbacks that ignore the argument still work. |
| Controlled selection on `Grid` or direct access to `useMultiDataMapGrid` | Replace records with zero-based source indices. See below. The map components handle this internally. |
| w2ui CSS, scripts or DOM selectors | Remove unused assets and update selectors or tests. You can remove `GridGlobalStyles`. |

If none apply, check the screen in both themes and try sorting, selecting, refreshing and opening a record.

### Double click

```tsx
<DataGrid {...props} doubleClickAction={({ row }) => openCustomer(row[0])} />
```

For a local `Grid`, use the same callback with `onDoubleClick`. Use entity keys for identity across queries.

### Controlled selection

```tsx
const [indices, setIndices] = useState<number[]>([]);

<Grid rows={rows} columns={columns} selectedIndices={indices}
    onSelectionSnapshot={s => setIndices(Array.from(s.sourceIndices()))} />
```

Replace `selectedRows` and `setSelectedRows` on the map hook with `selectedIndices` and `setSelectedIndices`. To convert old IDs, use `rows.map(r => r.recid - 1)`.

## Migrate gradually

Existing `gridColumnsOverrides`, `render` and `onSelectionChanged(rows, keys)` still work. For new code, prefer `cellStyle` for colors, `renderCell` for React and `onSelectionSnapshot` to read only the rows or keys you need. Snapshots iterate in source order.

The grid now uses KDataGrid navigation and row scrolling. The checkbox scrolls horizontally. Use Ctrl (Cmd on macOS) for multiple sorting, select all and copy. Drag selection is unavailable.

[Grid examples, sizing and themes](grid.md)
