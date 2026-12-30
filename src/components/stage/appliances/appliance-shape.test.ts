import { Box3, Vector3 } from "three";
import { describe, expect, it } from "vitest";

import {
  APPLIANCE_TYPES,
  appliancesOnSale,
  FIRST_APPLIANCE,
  RANGE_TOPS,
  reachesCeiling,
  usualBottomOf,
} from "../../../lib/plan/furniture/appliances.ts";
import type { Appliance } from "../../../lib/plan/furniture/appliances.ts";
import { newAppliancePiece } from "../../../lib/plan/furniture/new-piece.ts";
import { toShownPiece } from "../../../lib/plan/furniture/pieces-in-home.ts";
import { WALL_HEIGHT } from "../../../lib/plan/walls.ts";
import type { Layer } from "../products/product-model.ts";
import { applianceLayers, mergeLayers } from "./appliance-shape.ts";

const MILLIMETER = 0.001;
const LONGEST_GRIP = 0.07;

function boxAround(layers: Layer[]): Box3 {
  const shape = mergeLayers(layers);
  shape.computeBoundingBox();
  return shape.boundingBox ?? new Box3();
}

function isWrong(appliance: Appliance): boolean {
  const shown = toShownPiece(newAppliancePiece(appliance));
  if (shown.type !== "appliance") {
    return true;
  }
  const { width, depth } = appliance.size;
  const height = reachesCeiling(appliance.type) ? WALL_HEIGHT - appliance.bottom : appliance.size.height;
  const { body, grips } = applianceLayers(shown);
  const wanted = new Box3(new Vector3(-width / 2, 0, -depth / 2), new Vector3(width / 2, height, depth / 2));
  const { min, max } = boxAround(body);
  const withGrips = wanted.clone();
  withGrips.max.z += LONGEST_GRIP;
  const isTrueSize = Math.max(min.distanceTo(wanted.min), max.distanceTo(wanted.max)) < MILLIMETER;
  return !isTrueSize || !withGrips.containsBox(boxAround(grips));
}

describe("appliance models", () => {
  it("have the size of every appliance on sale, and only handles and knobs stick out in front", () => {
    const appliances = APPLIANCE_TYPES.flatMap((type) =>
      appliancesOnSale(type).flatMap((size) =>
        RANGE_TOPS.map((top) => ({ ...FIRST_APPLIANCE, type, size, top, bottom: usualBottomOf(type) })),
      ),
    );

    expect(appliances.length).toBeGreaterThan(0);
    expect(appliances.filter((appliance) => isWrong(appliance))).toStrictEqual([]);
  });
});
