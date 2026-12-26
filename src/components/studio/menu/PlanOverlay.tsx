import { useEffectEvent, useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";

import { addressOf } from "../../../lib/picture.ts";
import type { HomeFloor } from "../home.ts";
import { FoundParts } from "./FoundParts.tsx";
import { strokeFor } from "./stroke-for.ts";

type PlanOverlayProps = { floor: HomeFloor; onMissing: () => void };

export function PlanOverlay({ floor, onMissing }: PlanOverlayProps): ReactNode {
  const { name, picture, width, height, raw } = floor;
  const image = useRef<SVGImageElement>(null);
  const noteMissing = useEffectEvent(onMissing);
  useLayoutEffect(() => {
    const listeners = new AbortController();
    image.current?.addEventListener("error", () => noteMissing(), { signal: listeners.signal });
    return () => listeners.abort();
  }, []);
  return (
    <svg
      className="found"
      viewBox={`0 0 ${width} ${height}`}
      role="img"
      aria-label={`${name} with the walls, doors and windows that were found marked on it`}
    >
      <image ref={image} href={addressOf(picture)} width={width} height={height} preserveAspectRatio="none" />
      <FoundParts found={raw} stroke={strokeFor(raw, { width, height })} />
    </svg>
  );
}
