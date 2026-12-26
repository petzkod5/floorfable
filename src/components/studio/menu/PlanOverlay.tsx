import { useCallback, useState } from "react";
import type { ReactNode } from "react";

import type { Pixel, RawPlan } from "../../../lib/plan/schema.ts";
import { withKeys } from "../../../lib/with-keys.ts";

type PlanOverlayProps = { title: string; src: string; width: number; height: number; raw: RawPlan };

export function PlanOverlay({ title, src, width, height, raw }: PlanOverlayProps): ReactNode {
  const [isMissing, setIsMissing] = useState(false);
  const stroke = Math.max(width, height) / 160;
  const watch = useCallback((image: SVGImageElement) => {
    const noteMissing = (): void => setIsMissing(true);
    image.addEventListener("error", noteMissing);
    return () => image.removeEventListener("error", noteMissing);
  }, []);
  return (
    <>
      <svg
        className="overlay"
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`${title} with the walls, doors and windows that were found marked on it`}
      >
        <image ref={watch} href={src} width={width} height={height} preserveAspectRatio="none" />
        <FoundParts raw={raw} stroke={stroke} />
      </svg>
      {isMissing && (
        <p role="alert" className="picture-missing">
          The plan picture can&apos;t be shown right now. Your home is safe, and you can go on working on it.
        </p>
      )}
    </>
  );
}

function FoundParts({ raw, stroke }: { raw: RawPlan; stroke: number }): ReactNode {
  return (
    <>
      {withKeys(raw.walls, describeEnds).map(({ key, item: { start, end } }) => (
        <line key={key} className="wall" x1={start.x} y1={start.y} x2={end.x} y2={end.y} strokeWidth={stroke} />
      ))}
      {raw.stairs.map(({ path }) => (
        <polyline
          key={path.map((spot) => describeSpot(spot)).join(" ")}
          className="stair"
          points={path.map((spot) => describeSpot(spot)).join(" ")}
          strokeWidth={stroke}
        />
      ))}
      {withKeys(raw.openings, describeEnds).map(({ key, item: { kind, start, end } }) => (
        <line
          key={key}
          className={kind === "window" ? "window" : "door"}
          x1={start.x}
          y1={start.y}
          x2={end.x}
          y2={end.y}
          strokeWidth={stroke * 1.8}
        />
      ))}
    </>
  );
}

function describeSpot({ x, y }: Pixel): string {
  return `${x},${y}`;
}

function describeEnds({ start, end }: { start: Pixel; end: Pixel }): string {
  return `${start.x},${start.y},${end.x},${end.y}`;
}
