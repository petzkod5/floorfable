import { drawConsole, drawMirror, drawPictures, fillPath } from "./draw-wall-things.ts";
import { warm } from "./tones.ts";
import { DOOR, isBehind, project, ROOM, scaleAt } from "./view.ts";
import type { View } from "./view.ts";

type DrawThing = (context: CanvasRenderingContext2D, light: number) => void;
type Placed = { x: number; things: DrawThing[] };

const SHADOW = "#1b1d20";
const PLACE = 1.3;
const LAMP_LIGHT = 1.42;

const LEAVES = [
  [-1.02, 0.62],
  [-0.68, 0.86],
  [-0.36, 1.02],
  [-0.08, 1.12],
  [0.22, 1.05],
  [0.52, 0.9],
  [0.88, 0.68],
] as const;

const ROOMS: Placed[][] = [
  [
    { x: -PLACE, things: [drawLamp] },
    { x: PLACE, things: [drawPictures] },
  ],
  [
    { x: -PLACE, things: [drawMirror, drawConsole] },
    { x: PLACE, things: [drawPlant] },
  ],
  [
    { x: -PLACE, things: [drawPictures] },
    { x: PLACE, things: [drawLamp] },
  ],
  [
    { x: -PLACE, things: [drawPlant] },
    { x: PLACE, things: [drawMirror, drawConsole] },
  ],
];

export function drawThings(view: View, room: number, wall: number, light: number): void {
  if (isBehind(view, wall)) {
    return;
  }
  const { context } = view;
  const scale = scaleAt(view, wall);
  for (const { x, things } of ROOMS[room % ROOMS.length] ?? []) {
    context.save();
    context.translate(...project(view, [x, 0, wall]));
    context.scale(x < 0 ? scale : -scale, -scale);
    for (const draw of things) {
      draw(context, light);
    }
    context.restore();
  }
}

function drawLamp(context: CanvasRenderingContext2D): void {
  lightTheWall(context);
  context.fillStyle = SHADOW;
  context.fillRect(-0.012, 0.02, 0.024, 1.3);
  context.fillRect(-0.14, 0, 0.28, 0.025);
  const shade = context.createLinearGradient(0, 1.28, 0, 1.58);
  shade.addColorStop(0, "#f4cd96");
  shade.addColorStop(1, "#c2935a");
  context.fillStyle = shade;
  fillPath(context, new Path2D("M-.2 1.28H.2L.13 1.58H-.13z"));
}

function lightTheWall(context: CanvasRenderingContext2D): void {
  const glow = context.createRadialGradient(0, LAMP_LIGHT, 0.05, 0, LAMP_LIGHT, 1.15);
  glow.addColorStop(0, warm(0.34));
  glow.addColorStop(0.35, warm(0.13));
  glow.addColorStop(1, warm(0));
  context.fillStyle = glow;
  context.fillRect(PLACE - ROOM.halfWidth, 0, ROOM.halfWidth - DOOR.halfWidth, ROOM.height);
}

function drawPlant(context: CanvasRenderingContext2D): void {
  context.fillStyle = SHADOW;
  fillPath(context, new Path2D("M-.17 .36H.17L.12 0H-.12z"));
  for (const [lean, length] of LEAVES) {
    drawLeaf(context, lean, length);
  }
}

function drawLeaf(context: CanvasRenderingContext2D, lean: number, length: number): void {
  context.save();
  context.translate(0, 0.34);
  context.rotate(-lean * 0.62);
  context.beginPath();
  context.moveTo(-0.012, 0);
  context.quadraticCurveTo(-0.1, length * 0.62, lean * 0.12, length);
  context.quadraticCurveTo(0.11, length * 0.58, 0.012, 0);
  context.fill();
  context.restore();
}
