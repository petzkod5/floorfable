import { useFrame } from "@react-three/fiber";
import { useEffect, useMemo, useRef } from "react";
import type { RefObject } from "react";
import type { BufferGeometry, Group, Material } from "three";

import { itemAt } from "../../lib/item-at.ts";
import type { Paintwork } from "../../lib/plan/paint/paintwork.ts";
import { drawnHeight, placesInWave, riseAt } from "../../lib/plan/rise.ts";
import { setPatches } from "./indoor-light/patches.ts";
import { wallPatches } from "./indoor-light/wall-patches.ts";
import type { RiseRef } from "./rise.ts";
import { createRisenOutline, layFlat } from "./rising-walls.ts";
import type { DrawRise } from "./rising-walls.ts";
import { solidWalls } from "./wall-geometry.ts";

type RisingWalls = { solid: BufferGeometry; outline: Material; panesByWall: RefObject<Group | null> };

export function useRisingWalls(paintwork: Paintwork, rise: RiseRef): RisingWalls {
  const { walls } = paintwork;
  const { solid, draw } = useMemo(() => createFlatWalls(paintwork), [paintwork]);
  const places = useMemo(() => placesInWave(walls.map(({ wall }) => wall)), [walls]);
  const outline = useMemo(() => createRisenOutline(), []);
  const panesByWall = useRef<Group>(null);

  useEffect(() => () => solid.dispose(), [solid]);
  useEffect(() => () => outline.dispose(), [outline]);

  useFrame(() => {
    const { seconds } = rise.current;
    draw(seconds);
    for (const [index, panes] of panesByWall.current?.children.entries() ?? []) {
      panes.scale.setY(drawnHeight(riseAt(itemAt(places, index), seconds)));
    }
  });

  return { solid, outline, panesByWall };
}

function createFlatWalls(paintwork: Paintwork): { solid: BufferGeometry; draw: DrawRise } {
  const { walls } = paintwork;
  const solid = solidWalls(walls);
  if (walls.length > 0) {
    setPatches(solid, wallPatches(solid, paintwork));
  }
  return { solid, draw: layFlat(solid, walls) };
}
