import { useFrame, useThree } from "@react-three/fiber";
import { memo, useMemo, useRef } from "react";
import type { ReactNode } from "react";
import type { Group } from "three";

import type { House } from "../../../lib/house/house.ts";
import type { Level } from "../../../lib/house/level.ts";
import { wellFaces } from "../../../lib/house/wells.ts";
import type { LaidFloor } from "../../../lib/plan/flooring/flooring.ts";
import type { ShownPiece } from "../../../lib/plan/furniture/catalog.ts";
import type { Coat } from "../../../lib/plan/paint/coats.ts";
import { ComingFurniture } from "../ComingFurniture.tsx";
import type { Editing } from "../edit/editing.ts";
import type { EntryRef } from "../entry.ts";
import { Furniture } from "../Furniture.tsx";
import { Mirrors } from "../Mirrors.tsx";
import type { PieceMoves } from "../piece-moves.ts";
import { redrawShadows } from "../redraw-shadows.ts";
import type { FurnitureRelief } from "../relief/furniture-relief.ts";
import type { RiseRef } from "../rise.ts";
import type { SurfaceMaterials } from "../surface-materials.ts";
import type { FurnitureState } from "../use-furniture.ts";
import { Cap } from "./Cap.tsx";
import { EarthShade } from "./EarthShade.tsx";
import { Faces } from "./Faces.tsx";
import { StairFlights } from "./StairFlights.tsx";
import { Storey } from "./Storey.tsx";

type HouseModelProps = {
  house: House;
  surfaces: SurfaceMaterials;
  furniture: FurnitureState;
  relief: FurnitureRelief | null;
  pieceMoves: PieceMoves;
  walking: boolean;
  entry: EntryRef;
  rise: RiseRef;
  coats: Coat[];
  flooring: LaidFloor[];
  editing: Editing | null;
  paintable: Level | null;
};

type FurnishedStoreyProps = {
  shared: Omit<HouseModelProps, "furniture"> & Pick<FurnitureState, "models" | "own">;
  storey: { floor: number; level: Level; above: Level | undefined; pieces: ShownPiece[] };
};

const UNFURNISHED: ShownPiece[] = [];

export const HouseModel = memo<HouseModelProps>(HouseModelView);

function HouseModelView({ furniture, ...shell }: HouseModelProps): ReactNode {
  const { house, surfaces, entry } = shell;
  const scene = useThree((state) => state.scene);
  const overhead = useRef<Group>(null);
  const earth = useMemo(() => wellFaces(house.wells), [house.wells]);
  const { shingles, trim, walls } = house.roofs;

  useFrame(() => {
    const isShown = entry.current.isUnderRoof;
    if (overhead.current && overhead.current.visible !== isShown) {
      overhead.current.visible = isShown;
      redrawShadows(scene);
    }
  });

  const storeys = house.levels.map((level, index) => ({
    key: `${level.storey} ${level.name}`,
    floor: index,
    level,
    above: house.levels[index + 1],
    pieces: furniture.pieces[index] ?? UNFURNISHED,
  }));
  const shared = { ...shell, models: furniture.models, own: furniture.own };

  return (
    <>
      {storeys
        .filter(({ level }) => level.base <= 0)
        .map(({ key, ...storey }) => (
          <FurnishedStorey key={key} shared={shared} storey={storey} />
        ))}
      {storeys
        .filter(({ level }) => level.base < 0)
        .map(({ key, level, above }) => (
          <Cap key={key} stairs={house.stairs} level={level} above={above} surfaces={surfaces} />
        ))}
      <Faces faces={earth} material={surfaces.concrete} />
      <EarthShade house={house} />
      <group ref={overhead}>
        {storeys
          .filter(({ level }) => level.base > 0)
          .map(({ key, ...storey }) => (
            <FurnishedStorey key={key} shared={shared} storey={storey} />
          ))}
        {storeys
          .filter(({ level }) => level.base >= 0)
          .map(({ key, level, above }) => (
            <Cap key={key} stairs={house.stairs} level={level} above={above} surfaces={surfaces} />
          ))}
        <Faces faces={shingles} material={surfaces.roof} />
        <Faces faces={trim} material={surfaces.trim} />
        <Faces faces={walls} material={surfaces.trim} />
      </group>
    </>
  );
}

function FurnishedStorey({ shared, storey }: FurnishedStoreyProps): ReactNode {
  const { house, surfaces, models, own, relief, pieceMoves, walking, entry, rise } = shared;
  const { coats, flooring, editing, paintable } = shared;
  const { floor, level, above, pieces } = storey;
  return (
    <>
      <Storey
        level={level}
        stairs={house.stairs}
        pieces={pieces}
        above={above}
        surfaces={surfaces}
        relief={relief}
        rise={rise}
        entry={entry}
        walking={walking}
        coats={coats}
        flooring={flooring}
        editing={level === paintable ? editing : null}
      />
      <StairFlights house={house} level={level} surfaces={surfaces} />
      {models && (
        <group position-y={level.base}>
          <Furniture
            pieces={pieces}
            models={models}
            own={own}
            relief={relief}
            rise={rise}
            floor={floor}
            moves={pieceMoves}
          />
          <Mirrors plan={level.placed} pieces={pieces} rise={rise} floor={floor} moves={pieceMoves} />
          <ComingFurniture models={models} own={own} floor={floor} coming={pieceMoves.coming} />
        </group>
      )}
    </>
  );
}
