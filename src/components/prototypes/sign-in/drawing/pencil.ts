import type { Point } from "./house.ts";

export const PAPER = "#2b2e33";
export const WALL_LINE = "#a4a7ab";
export const WALL_FILL = "#373b41";

export type Sheet = {
  context: CanvasRenderingContext2D;
  scale: number;
  tilt: number;
  time: number;
};

const FAMILY = "Geist, system-ui, sans-serif";

export function inkOf(strength: number): string {
  return `rgb(243 244 245 / ${strength})`;
}

export function progressAt(time: number, start: number, duration: number): number {
  const part = Math.min(Math.max((time - start) / duration, 0), 1);
  return (1 - Math.cos(part * Math.PI)) / 2;
}

export function inTurn(index: number, count: number, [first, last]: Point): number {
  return first + (index / Math.max(count - 1, 1)) * (last - first);
}

export function setPencil({ context, scale }: Sheet, pixels: number, color: string): void {
  context.lineWidth = pixels / scale;
  context.strokeStyle = color;
}

export function strokeLine(context: CanvasRenderingContext2D, from: Point, to: Point, reach = 1): void {
  if (reach <= 0) {
    return;
  }
  context.beginPath();
  context.moveTo(...from);
  context.lineTo(from[0] + (to[0] - from[0]) * reach, from[1] + (to[1] - from[1]) * reach);
  context.stroke();
}

export type Lettering = { at: Point; angle: number; pixels: number; color: string; lift?: number };

export function writeText({ context, scale, tilt }: Sheet, text: string, lettering: Lettering): void {
  const { at, angle, pixels, color, lift = 0 } = lettering;
  const isUpsideDown = Math.sin(angle + tilt) > 0.5;
  context.save();
  context.translate(...at);
  context.rotate(isUpsideDown ? angle + Math.PI : angle);
  context.scale(1 / scale, 1 / scale);
  context.fillStyle = color;
  context.font = `500 ${pixels}px ${FAMILY}`;
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillText(text, 0, -lift);
  context.restore();
}
