import type { Spot } from "../../../lib/plan/geometry.ts";

export type Pen = CanvasRenderingContext2D;
type Look = { fill?: string; edge?: string; width?: number; dash?: number[] };
type Lettering = { size: number; color: string };

export const PAPER = "#ffffff";

const THIN = 0.02;
const HALO = 0.06;

export function fillPath(pen: Pen, path: string, look: Look): void {
  drawShape(pen, new Path2D(path), look);
}

function drawShape(pen: Pen, shape: Path2D, { fill, edge, width = THIN, dash = [] }: Look): void {
  if (fill !== undefined) {
    pen.fillStyle = fill;
    pen.fill(shape);
  }
  if (edge !== undefined) {
    pen.strokeStyle = edge;
    pen.lineWidth = width;
    pen.setLineDash(dash);
    pen.stroke(shape);
    pen.setLineDash([]);
  }
}

export function writeAt(pen: Pen, words: string, { x, z }: Spot, { size, color }: Lettering): void {
  pen.save();
  pen.translate(x, z);
  pen.font = `600 ${size}px sans-serif`;
  pen.textAlign = "center";
  pen.textBaseline = "middle";
  pen.strokeStyle = PAPER;
  pen.lineWidth = HALO;
  pen.strokeText(words, 0, 0);
  pen.fillStyle = color;
  pen.fillText(words, 0, 0);
  pen.restore();
}
