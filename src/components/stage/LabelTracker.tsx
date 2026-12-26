import { useFrame } from "@react-three/fiber";
import { useMemo } from "react";
import type { ReactNode, RefObject } from "react";
import { Vector3 } from "three";
import type { Camera } from "three";

import { itemAt } from "../../lib/item-at.ts";
import { fitNames } from "../../lib/names-apart.ts";
import type { ScreenSpot } from "../../lib/names-apart.ts";
import { centroidOf } from "../../lib/plan/geometry.ts";
import type { Room } from "../../lib/plan/model.ts";
import { lowestRise } from "../../lib/plan/rise.ts";
import { WALL_HEIGHT } from "../../lib/plan/walls.ts";
import type { RiseRef } from "./rise.ts";
import { useLabelPicking } from "./use-label-picking.ts";
import { sizesOf, useNameTags } from "./use-name-tags.ts";
import type { NameTag } from "./use-name-tags.ts";

type LabelTrackerProps = { rooms: Room[]; labels: RefObject<HTMLDivElement | null>; rise: RiseRef };
type NameSpot = { index: number; spot: Vector3 };
type NameInView = { tag: NameTag; middle: ScreenSpot };

export function LabelTracker({ rooms, labels, rise }: LabelTrackerProps): ReactNode {
  const spots = useMemo(() => spotsFromLargest(rooms), [rooms]);
  const tagOf = useNameTags();
  useLabelPicking(labels);
  useFrame(({ camera }) => {
    const { current } = labels;
    if (current) {
      camera.updateMatrixWorld();
      current.classList.toggle("rising", lowestRise(rise.current.seconds) < 1);
      showApart(namesInView(current, spots, { camera, tagOf }));
    }
  });
  return null;
}

function spotsFromLargest(rooms: Room[]): NameSpot[] {
  return rooms
    .map(({ corners, area }, index) => ({ index, area, middle: centroidOf(corners) }))
    .toSorted((first, second) => second.area - first.area)
    .map(({ index, middle: { x, z } }) => ({ index, spot: new Vector3(x, WALL_HEIGHT * 0.6, z) }));
}

function namesInView(
  labels: HTMLElement,
  spots: NameSpot[],
  { camera, tagOf }: { camera: Camera; tagOf: (label: HTMLElement) => NameTag },
): NameInView[] {
  const { clientWidth, clientHeight } = labels;
  return spots.flatMap(({ index, spot }) => {
    const label = labels.children[index];
    if (!(label instanceof HTMLElement)) {
      return [];
    }
    const tag = tagOf(label);
    const { x, y, z } = spot.clone().project(camera);
    if (z >= 1) {
      tag.fit = null;
      label.style.visibility = "hidden";
      return [];
    }
    return [{ tag, middle: { x: ((x + 1) / 2) * clientWidth, y: ((1 - y) / 2) * clientHeight } }];
  });
}

function showApart(names: NameInView[]): void {
  const fits = fitNames(names.map(({ tag, middle }) => ({ middle, sizes: sizesOf(tag), before: tag.fit })));
  for (const [order, { tag, middle }] of names.entries()) {
    const fit = itemAt(fits, order);
    const { dataset, style } = tag.label;
    if (fit !== tag.fit) {
      tag.fit = fit;
      dataset["fit"] = fit;
    }
    style.visibility = "visible";
    style.transform = `translate(${middle.x}px, ${middle.y}px) translate(-50%, -50%)`;
  }
}
