import { type CSSObject, type MantineTheme, useCss, useMantineTheme } from "@mantine/core";
import type { GridAppearance, GridStyleParams, GridStylePart, GridStyles } from "./types";

// KDataGrid owns the virtualized DOM. Scope rules to its public selectors once per grid.
// Selected cells paint the row background, including when the pointer is over it.
const selectors: Record<Exclude<GridStylePart, "root">, string> = {
    header: ".kdg-header-row",
    headerCell: ".kdg-header-cell",
    row: ".kdg-row",
    cell: ".kdg-cell",
    selectedRow: ".kdg-row-selected .kdg-cell",
    currentCell: ".kdg-cell-current",
    sortIndicator: ".kdg-sort-glyph",
    resizeHandle: ".kdg-resize-handle",
    checkbox: ".kdg-selection-checkbox",
    scrollbar: ".kdg-vscrollbar-track",
};

function scoped(styles: GridStyles): CSSObject {
    const result: CSSObject = { ...styles.root };
    for (const part of Object.keys(selectors) as (keyof typeof selectors)[]) {
        if (styles[part]) result["& " + selectors[part]] = styles[part];
    }
    return result;
}

function baseStyles(theme: MantineTheme, props: GridStyleParams): CSSObject {
    const dark = theme.colorScheme === "dark";
    const modern = props.gridTheme === "modern";
    const surface = dark ? "#131316" : "#ffffff";
    const muted = dark ? "#a1a1aa" : "#6b6b76";
    const accent = "var(--kdg-accent-color, " + (dark ? "#818cf8" : "#4f46e5") + ")";
    const line = dark ? "#2e2e33" : "#e4e4e7";
    const border = "1px solid var(--kdg-border-color, " + line + ")";
    const padding = modern ? "10px 14px" : undefined;
    const showGrip = props.columnBorders === false || (modern && !props.columnBorders);
    return {
        colorScheme: theme.colorScheme,
        ...(modern || props.gridTheme === "standard" ? {
            fontFamily: theme.fontFamily,
            "--kdg-accent-color": theme.fn.variant({ variant: "light", color: theme.primaryColor }).color,
        } : {}),
        ...(modern ? {
            "--kdg-bg-color": surface,
            "--kdg-fg-color": dark ? "#fafafa" : "#18181b",
            "--kdg-header-bg-color": surface,
            "--kdg-border-color": line,
            "--kdg-border-color-soft": dark ? "#222226" : "#f0f0f2",
            ...(props.striped === undefined ? { "--kdg-row-alternate-bg": "transparent" } : {}),
            "--kdg-row-hover-bg": dark ? "#27272a" : "#f4f4f5",
            "--kdg-row-selected-bg": "color-mix(in srgb, " + accent + " " + (dark ? 36 : 16) + "%, var(--kdg-bg-color))",
            "--kdg-current-accent-color": accent,
            "--kdg-scrollbar-track-color": surface,
            "--kdg-scrollbar-thumb-color": dark ? "#3f3f46" : "#d4d4d8",
            "--kdg-scrollbar-thumb-hover-color": muted,
        } : {}),
        ...(modern ? {
            fontSize: theme.fontSizes.sm,
            borderRadius: theme.fn.radius(theme.defaultRadius),
            "& .kdg-sort-glyph": { color: accent, opacity: 1 },
            "& .kdg-header-spacer, & .kdg-vscrollbar-track": { borderLeft: 0 },
            // Rounding the cell also cuts into the selection background when the outline is hidden.
            "& .kdg-cell-current": {
                outlineOffset: -3,
                borderRadius: (props.currentCellIndicator ?? "always") === "always" ? 6 : undefined,
            },
            "& .kdg-selection-checkbox": { accentColor: accent },
        } : {}),
        ...(props.striped === false ? { "& .kdg-row, & .kdg-empty-area": { "--kdg-row-alternate-bg": "transparent" } } : {}),
        ...(props.highlightOnHover === false ? { "--kdg-row-hover-bg": "var(--kdg-bg-color, #fff)" } : {}),
        ...(props.withBorder === false ? { border: 0 } : {}),
        "& .kdg-header-cell": {
            ...(modern ? { color: muted, fontSize: theme.fontSizes.sm, fontWeight: 500 } : {}),
            padding: props.compact ? "5px 7px" : padding,
        },
        "& .kdg-cell": { padding: props.compact ? "2px 7px" : padding },
        "& .kdg-cell, & .kdg-header-cell, & .kdg-empty-column": {
            ...(props.columnBorders ? { borderRight: border } : modern || props.columnBorders === false ? { borderRight: 0 } : {}),
            "&:has(.kdg-selection-checkbox)": { paddingInline: 0 },
        },
        "& .kdg-resize-handle": showGrip
            ? { background: "linear-gradient(" + muted + ", " + muted + ") center / 1px 40% no-repeat" }
            : props.columnBorders ? { backgroundImage: "none" } : {},
        ...(props.rowBorders === false ? { "--kdg-empty-row-border-width": "0px" } : {}),
        "& .kdg-row": props.rowBorders === undefined ? {} : {
            borderBottomWidth: props.rowBorders ? 1 : 0,
            borderBottomStyle: props.rowBorders ? "solid" : "none",
        },
        "& .kdg-cell.mm-grid-painted": { backgroundColor: "var(--mm-grid-background)" },
        "& .kdg-row-selected .kdg-cell.mm-grid-painted": {
            backgroundColor: "color-mix(in srgb, " + accent + " 16%, var(--mm-grid-background))",
        },
        "& img": { maxWidth: "100%" },
    };
}

export function useGridClassName(options: GridAppearance) {
    const theme = useMantineTheme();
    const { css, cx } = useCss();
    const shared = theme.components.MicroMGrid;
    const { gridTheme, compact, striped, highlightOnHover, columnBorders, rowBorders, withBorder, currentCellIndicator, currentRowIndicator } = options;
    const params = { gridTheme, compact, striped, highlightOnHover, columnBorders, rowBorders, withBorder, currentCellIndicator, currentRowIndicator };
    const global = typeof shared?.styles === "function" ? shared.styles(theme, params, {}) : shared?.styles;
    const local = typeof options.styles === "function" ? options.styles(theme, params) : options.styles;

    // Keep application overrides above the base theme even with a prepended Emotion cache.
    const generated = css(
        // Tint the actual surface. A theme can supply its own alternate color.
        striped && { ":where(&.kdg-root)": { "--kdg-row-alternate-bg": "color-mix(in srgb, var(--kdg-fg-color, currentColor) 4%, transparent)" } },
        { "&.kdg-root": baseStyles(theme, params) },
        global && { "&&.kdg-root": scoped(global) },
        local && { "&&.kdg-root": scoped(local) },
    );
    return cx(gridTheme, generated, shared?.classNames?.root, options.classNames?.root);
}
