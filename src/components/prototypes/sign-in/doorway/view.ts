export type Spot = readonly [x: number, y: number, z: number];

export type View = {
  context: CanvasRenderingContext2D;
  width: number;
  height: number;
  camera: number;
  reach: number;
};

export const ROOM = { halfWidth: 1.75, height: 2.62, depth: 5.2, wall: 0.24 } as const;
export const DOOR = { halfWidth: 0.76, height: 2.32 } as const;
export const REST_DISTANCE = 3.2;
const EYE = DOOR.height / 2;
const NEAREST = 0.16;

export function viewOf(context: CanvasRenderingContext2D, width: number, height: number, camera: number): View {
  const doorHeight = Math.max(height * 0.76, 610);
  const doorScale = Math.min(doorHeight / DOOR.height, (width - 14) / (2 * DOOR.halfWidth));
  return { context, width, height, camera, reach: doorScale * REST_DISTANCE };
}

export function scaleAt({ camera, reach }: View, z: number): number {
  return reach / Math.max(z - camera, NEAREST);
}

export function project(view: View, [x, y, z]: Spot): [number, number] {
  const scale = scaleAt(view, z);
  return [view.width / 2 + x * scale, view.height / 2 - (y - EYE) * scale];
}

export function isBehind({ camera }: View, z: number): boolean {
  return z - camera <= NEAREST;
}

export function fillFace(view: View, corners: readonly Spot[], fill: string | CanvasGradient): void {
  const { context } = view;
  context.beginPath();
  for (const corner of corners) {
    context.lineTo(...project(view, corner));
  }
  context.closePath();
  context.fillStyle = fill;
  context.fill();
}

export function strokePath(view: View, spots: readonly Spot[], color: string, pixels = 1): void {
  const { context } = view;
  context.beginPath();
  for (const spot of spots) {
    context.lineTo(...project(view, spot));
  }
  context.strokeStyle = color;
  context.lineWidth = pixels;
  context.stroke();
}
