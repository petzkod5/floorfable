import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { RefObject } from "react";
import type { BufferGeometry, Group, Material } from "three";

import { itemAt } from "../../lib/item-at.ts";
import { drawnHeight, placesInWave, riseAt } from "../../lib/plan/rise.ts";
import type { SolidWall } from "../../lib/plan/walls.ts";
import type { RiseRef } from "./rise.ts";
import { createRisenOutline, createRisenShadow, layFlat } from "./rising-walls.ts";
import type { DrawRise } from "./rising-walls.ts";
import { solidWalls } from "./wall-geometry.ts";

type RisingWalls = {
  solid: BufferGeometry;
  shadow: Material;
  outline: Material;
  panesByWall: RefObject<Group | null>;
};

export function useRisingWalls(walls: SolidWall[], rise: RiseRef): RisingWalls {
  const { solid, draw } = useMemo(() => createFlatWalls(walls), [walls]);
  const places = useMemo(() => placesInWave(walls.map(({ wall }) => wall)), [walls]);
  const shadow = useMemo(() => createRisenShadow(), []);
  const outline = useMemo(() => createRisenOutline(), []);
  const panesByWall = useRef<Group>(null);

  useEffect(() => () => solid.dispose(), [solid]);
  useEffect(() => () => shadow.dispose(), [shadow]);
  useEffect(() => () => outline.dispose(), [outline]);

  useFrame(() => {
    const { seconds } = rise.current;
    draw(seconds);
    for (const [index, panes] of panesByWall.current?.children.entries() ?? []) {
      panes.scale.setY(drawnHeight(riseAt(itemAt(places, index), seconds)));
    }
  });

  return { solid, shadow, outline, panesByWall };
}

function createFlatWalls(walls: SolidWall[]): { solid: BufferGeometry; draw: DrawRise } {
  const solid = solidWalls(walls);
  return { solid, draw: layFlat(solid, walls) };
}
