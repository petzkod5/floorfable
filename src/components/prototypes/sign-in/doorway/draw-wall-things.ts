import { pale, SURFACES, toneOf } from "./tones.ts";

type Picture = { bottom: number; height: number; hill: string };

const FRAME = "#1b1d20";
const PICTURES: Picture[] = [
  { bottom: 1.4, height: 0.54, hill: "M-.12 .1V.24C-.06 .32 0 .2 .12 .3V.1z" },
  { bottom: 0.78, height: 0.48, hill: "M-.12 .1V.28C-.04 .2 .04 .26 .12 .18V.1z" },
];

export function drawPictures(context: CanvasRenderingContext2D, light: number): void {
  for (const { bottom, height, hill } of PICTURES) {
    context.save();
    context.translate(0, bottom);
    context.fillStyle = "rgb(0 0 0 / 0.14)";
    context.fillRect(-0.18, -0.03, 0.42, height);
    context.fillStyle = FRAME;
    context.fillRect(-0.21, 0, 0.42, height);
    context.fillStyle = toneOf(SURFACES.trim, light, 1.15);
    context.fillRect(-0.195, 0.015, 0.39, height - 0.03);
    context.fillStyle = toneOf(SURFACES.trim, light, 0.86);
    context.fillRect(-0.12, 0.1, 0.24, height - 0.2);
    context.fillStyle = toneOf(SURFACES.end, light, 0.72);
    fillPath(context, new Path2D(hill));
    context.restore();
  }
}

export function drawMirror(context: CanvasRenderingContext2D, light: number): void {
  const glass = context.createLinearGradient(-0.25, 1.75, 0.25, 1.25);
  glass.addColorStop(0, toneOf(SURFACES.trim, light, 1.25));
  glass.addColorStop(1, toneOf(SURFACES.end, light, 0.9));
  fillDisc(context, 0.3, FRAME);
  fillDisc(context, 0.28, glass);
}

function fillDisc(context: CanvasRenderingContext2D, radius: number, fill: string | CanvasGradient): void {
  context.fillStyle = fill;
  context.beginPath();
  context.arc(0, 1.5, radius, 0, Math.PI * 2);
  context.fill();
}

export function drawConsole(context: CanvasRenderingContext2D): void {
  context.fillStyle = FRAME;
  context.fillRect(-0.34, 0.74, 0.68, 0.04);
  context.fillRect(-0.32, 0, 0.028, 0.75);
  context.fillRect(0.292, 0, 0.028, 0.75);
  context.fillRect(-0.32, 0.18, 0.64, 0.02);
  context.fillStyle = pale(0.2);
  fillPath(context, new Path2D("M.1 .78C.05 .84 .05 .92 .13 .97V1.03H.19V.97C.27 .92 .27 .84 .22 .78z"));
}

export function fillPath(context: CanvasRenderingContext2D, path: Path2D): void {
  context.fill(path);
}
