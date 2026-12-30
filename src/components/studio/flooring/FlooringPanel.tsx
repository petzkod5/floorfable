import type { ReactNode } from "react";

import { floorFor, SURFACES } from "../../../lib/materials.ts";
import { finishName, FLOOR_COLORS } from "../../../lib/plan/flooring/floor-colors.ts";
import type { Finish, FloorMaterial } from "../../../lib/plan/flooring/flooring.ts";
import { asSentence } from "../../../lib/plan/furniture/describe-arranging.ts";
import { ColorChip } from "../../stage/edit/ColorChip.tsx";
import { PaintMixer } from "../../stage/edit/PaintMixer.tsx";
import { Switch } from "../../Switch.tsx";
import type { FlooringControl, RoomFloor } from "./use-flooring.ts";

type FlooringPanelProps = { flooring: FlooringControl };

const MATERIALS: { value: FloorMaterial; label: string }[] = [
  { value: "wood", label: "Wood" },
  { value: "tile", label: "Tile" },
  { value: "concrete", label: "Concrete" },
  { value: "carpet", label: "Carpet" },
];
const USUAL = "Usual floor";

export function FlooringPanel({ flooring }: FlooringPanelProps): ReactNode {
  const { material, inHand, changeMaterial, onLayAll } = flooring;
  return (
    <div className="flooring-tools">
      <header>
        <h2>Flooring</h2>
        <p>{nameOf(inHand)}</p>
      </header>
      <Switch label="Material" options={MATERIALS} value={material} onChange={changeMaterial} />
      <FloorColors flooring={flooring} />
      <p className="flooring-hint">Click a room on the plan, or choose it here.</p>
      <button type="button" className="flooring-all" onClick={onLayAll}>
        All rooms on this floor
      </button>
      <RoomFloors flooring={flooring} />
    </div>
  );
}

function FloorColors({ flooring: { material, inHand, choose } }: FlooringPanelProps): ReactNode {
  const colors = FLOOR_COLORS[material];
  return (
    <>
      <div className="paint-colors" role="group" aria-label="Color">
        {colors.map(({ name, color }) => (
          <button
            key={color}
            type="button"
            className="paint-color"
            data-material={material}
            style={{ backgroundColor: color }}
            aria-label={name}
            title={name}
            aria-pressed={inHand?.material === material && inHand.color === color}
            onClick={() => choose({ material, color })}
          />
        ))}
        <button
          type="button"
          className="paint-color bare"
          aria-label={USUAL}
          title={USUAL}
          aria-pressed={inHand === null}
          onClick={() => choose(null)}
        />
      </div>
      <PaintMixer
        key={material}
        color={inHand?.color ?? colors[0]?.color ?? null}
        onMix={(color) => choose({ material, color })}
      />
    </>
  );
}

function RoomFloors({ flooring: { rooms, onLay } }: FlooringPanelProps): ReactNode {
  return (
    <ul className="room-list" aria-label="Rooms">
      {rooms.map((room) => (
        <li key={room.id}>
          <button type="button" onClick={() => onLay(room.index)}>
            <ColorChip color={colorOf(room)} />
            {room.name}
            <span>{nameOf(room.finish)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function colorOf({ finish, kind }: RoomFloor): string {
  return finish?.color ?? SURFACES[floorFor(kind)].plain;
}

function nameOf(finish: Finish | null): string {
  return finish ? asSentence(finishName(finish)) : USUAL;
}
