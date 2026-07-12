/**
 * Chart palette — validated dark-surface categorical steps (fixed order,
 * never cycled) plus sequential blue ramp. See design tokens in globals.css.
 */
export const SERIES = [
  "#3987e5", // blue
  "#199e70", // aqua
  "#c98500", // yellow
  "#9085e9", // violet
  "#e66767", // red
  "#d55181", // magenta
  "#d95926", // orange
] as const;

export const SEQUENTIAL = [
  "#cde2fb",
  "#9ec5f4",
  "#6da7ec",
  "#3987e5",
  "#256abf",
  "#1c5cab",
  "#104281",
] as const;

export const UP = "#199e70";
export const DOWN = "#e66767";

export const GRID = "rgba(255,255,255,0.06)";
export const AXIS_TEXT = "#6b6a64";

export const TOOLTIP_STYLE = {
  background: "rgba(12,12,13,0.92)",
  border: "1px solid rgba(255,255,255,0.12)",
  borderRadius: 10,
  padding: "8px 12px",
  fontSize: 12,
  backdropFilter: "blur(10px)",
  color: "#f5f5f4",
} as const;
