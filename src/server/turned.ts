import type { OpenedPicture, Size } from "./open-picture.ts";

export type Area = Size & { left: number; top: number };
type Stored = Pick<OpenedPicture, "width" | "height" | "orientation">;

const LAST_COLUMN_FIRST = new Set([2, 3, 7, 8]);
const LAST_ROW_FIRST = new Set([3, 4, 6, 7]);
const COLUMNS_BECOME_ROWS = new Set([5, 6, 7, 8]);

export function turnUpright(area: Area, { width, height, orientation }: Stored): Area {
  const across = LAST_COLUMN_FIRST.has(orientation) ? width - area.left - area.width : area.left;
  const down = LAST_ROW_FIRST.has(orientation) ? height - area.top - area.height : area.top;
  return COLUMNS_BECOME_ROWS.has(orientation)
    ? { left: down, top: across, width: area.height, height: area.width }
    : { left: across, top: down, width: area.width, height: area.height };
}

export function findUprightTopLeft({ width, height, orientation }: Stored): { x: number; y: number } {
  return {
    x: LAST_COLUMN_FIRST.has(orientation) ? width - 1 : 0,
    y: LAST_ROW_FIRST.has(orientation) ? height - 1 : 0,
  };
}
