import type { ReactNode } from "react";

import { itemAt } from "../../../lib/item-at.ts";
import type { Pixel, RawPlan } from "../../../lib/plan/schema.ts";
import { withKeys } from "../../../lib/with-keys.ts";

export type Found = Pick<RawPlan, "walls" | "openings" | "stairs">;
type MarkProps = { path: Pixel[]; stroke: number };

export function FoundParts({ found, stroke }: { found: Found; stroke: number }): ReactNode {
  const { walls, stairs, openings } = found;
  const lines = withKeys(
    openings.map(({ kind, start, end }) => ({ kind, path: [start, end] })),
    ({ path }) => toPoints(path),
  );
  const wallLines = withKeys(
    walls.map(({ start, end }) => [start, end]),
    toPoints,
  );
  return (
    <>
      {wallLines.map(({ key, item }) => (
        <polyline key={key} className="halo" points={toPoints(item)} strokeWidth={stroke * 1.8} />
      ))}
      {wallLines.map(({ key, item }) => (
        <WallMark key={key} path={item} stroke={stroke} />
      ))}
      {withKeys(stairs, ({ path }) => toPoints(path)).map(({ key, item: { path } }) => (
        <StairMark key={key} path={path} stroke={stroke} />
      ))}
      {lines.map(({ key, item: { kind, path } }) =>
        kind === "window" ? (
          <WindowMark key={key} path={path} stroke={stroke} />
        ) : (
          <DoorMark key={key} path={path} stroke={stroke} />
        ),
      )}
    </>
  );
}

export function WallMark({ path, stroke }: MarkProps): ReactNode {
  return <polyline className="wall" points={toPoints(path)} strokeWidth={stroke} />;
}

export function DoorMark({ path, stroke }: MarkProps): ReactNode {
  const points = toPoints(path);
  const ends = [itemAt(path, 0), itemAt(path, path.length - 1)];
  return (
    <g className="door">
      <polyline className="halo" points={points} strokeWidth={stroke * 2.4} />
      <polyline points={points} strokeWidth={stroke * 1.2} />
      {withKeys(ends, (end) => toPoints([end])).map(({ key, item: { x, y } }) => (
        <circle key={key} cx={x} cy={y} r={stroke * 1.5} strokeWidth={stroke * 0.5} />
      ))}
    </g>
  );
}

export function WindowMark({ path, stroke }: MarkProps): ReactNode {
  const points = toPoints(path);
  return (
    <g className="window">
      <polyline className="halo" points={points} strokeWidth={stroke * 3.6} />
      <polyline points={points} strokeWidth={stroke * 2.8} />
      <polyline className="inside" points={points} strokeWidth={stroke * 1.3} />
    </g>
  );
}

export function StairMark({ path, stroke }: MarkProps): ReactNode {
  const points = toPoints(path);
  return (
    <g className="stair">
      <polyline className="halo" points={points} strokeWidth={stroke * 4.4} />
      <polyline points={points} strokeWidth={stroke * 0.7} />
      <polyline
        points={points}
        strokeWidth={stroke * 3.6}
        strokeDasharray={`${stroke * 0.7} ${stroke * 1.3}`}
        strokeDashoffset={stroke * -0.65}
      />
    </g>
  );
}

function toPoints(path: Pixel[]): string {
  return path.map(({ x, y }) => `${x},${y}`).join(" ");
}
