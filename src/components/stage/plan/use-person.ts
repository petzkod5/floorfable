import { useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

import { seenArea } from "../../../lib/house/sight.ts";
import type { Sightlines } from "../../../lib/house/sight.ts";
import { clamp } from "../../../lib/plan/geometry.ts";
import { away } from "../../../lib/plan/path.ts";
import { forward } from "../../../lib/plan/walk.ts";
import type { PoseStore, SeenPose } from "../pose-store.ts";
import { placeNames } from "./name-places.ts";
import type { InTheWay, OnPlan } from "./name-places.ts";
import { pixelAt } from "./plan-scale.ts";
import type { PlanScale } from "./plan-scale.ts";
import { pointsOf } from "./shapes.ts";

export type PersonOnPlan = {
  poses: PoseStore;
  floor: number;
  onPlan: OnPlan;
  sightlines: Sightlines;
  widthOfView: number;
  scale: PlanScale;
};
type Marks = {
  marker: RefObject<HTMLDivElement | null>;
  sight: RefObject<SVGPolygonElement | null>;
  names: RefObject<HTMLDivElement | null>;
};

const PERSON_REACH = 15;
const HANDLE_REACH = 10;
const TO_HANDLE = 46;

export function usePerson({ poses, floor, onPlan, sightlines, widthOfView, scale }: PersonOnPlan): Marks {
  const marker = useRef<HTMLDivElement>(null);
  const sight = useRef<SVGPolygonElement>(null);
  const names = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const places = placeNames(elementsIn(names), onPlan, scale);
    const inTheWay = (pose: SeenPose): InTheWay[] => [
      { at: pose, reach: PERSON_REACH / scale.pixelsPerMeter },
      {
        at: away(pose, forward(pose.heading), TO_HANDLE / scale.pixelsPerMeter),
        reach: HANDLE_REACH / scale.pixelsPerMeter,
      },
    ];
    const follow = (): void => {
      const pose = poses.get();
      const here = pose?.floor === floor ? pose : null;
      moveMarker(marker.current, here, scale);
      sight.current?.setAttribute("points", here ? pointsOf(seenArea(here, widthOfView, sightlines)) : "");
      places.keepClearOf(here ? inTheWay(here) : []);
    };
    follow();
    return poses.subscribe(follow);
  }, [poses, floor, onPlan, sightlines, widthOfView, scale]);

  return { marker, sight, names };
}

function moveMarker(marker: HTMLElement | null, pose: SeenPose | null, scale: PlanScale): void {
  if (!marker) {
    return;
  }
  marker.toggleAttribute("data-away", pose === null);
  if (pose) {
    const { x, y } = pixelAt(scale, pose);
    const place = `translate(${clamp(x, 0, scale.width)}px, ${clamp(y, 0, scale.height)}px)`;
    marker.style.transform = `${place} rotate(${-pose.heading}rad)`;
  }
}

function elementsIn({ current }: RefObject<HTMLElement | null>): HTMLElement[] {
  return [...(current?.children ?? [])].filter((element) => element instanceof HTMLElement);
}
