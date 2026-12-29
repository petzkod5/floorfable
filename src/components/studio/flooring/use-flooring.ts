import { useMemo, useState } from "react";

import { shortReason } from "../../../lib/draw/short-reason.ts";
import { roomIdsOf } from "../../../lib/home/room-ids.ts";
import { hasFloorToLay } from "../../../lib/house/level.ts";
import type { Level } from "../../../lib/house/level.ts";
import { itemAt } from "../../../lib/item-at.ts";
import { describeLaying, finishName, FLOOR_COLORS } from "../../../lib/plan/flooring/floor-colors.ts";
import { finishAt, floorPlaceOf } from "../../../lib/plan/flooring/flooring.ts";
import type { Finish, FloorMaterial } from "../../../lib/plan/flooring/flooring.ts";
import { asSentence } from "../../../lib/plan/furniture/describe-arranging.ts";
import { describeRoom } from "../../../lib/plan/paint/room-words.ts";
import type { RoomKind } from "../../../lib/plan/schema.ts";
import type { Laying } from "../../stage/plan/laying.ts";
import type { OpenPanel } from "../dock/use-open-panel.ts";
import { PREVIEW } from "../draw/use-walls.ts";
import type { HomeEdit } from "../home-history.ts";
import { levelOnShow } from "../home.ts";
import type { Homes } from "../use-homes.ts";

type FlooringOptions = { homes: Homes; panel: OpenPanel; isPaused: boolean; say: (text: string) => void };
export type RoomFloor = { id: string; index: number; name: string; kind: RoomKind; finish: Finish | null };
export type FlooringControl = Laying & {
  rooms: RoomFloor[];
  material: FloorMaterial;
  inHand: Finish | null;
  changeMaterial: (material: FloorMaterial) => void;
  choose: (finish: Finish | null) => void;
  onLayAll: () => void;
};
export type FlooringDesk = { flooring: FlooringControl | null; begin: () => void };

const FIRST_MATERIAL = "wood";

export function useFlooring({ homes, panel, isPaused, say }: FlooringOptions): FlooringDesk {
  const [material, setMaterial] = useState<FloorMaterial>(FIRST_MATERIAL);
  const [inHand, setInHand] = useState<Finish | null>(() => firstOf(FIRST_MATERIAL));
  const { home, mode, changeMode } = homes;
  const level = levelOnShow(home);
  const rooms = useMemo(() => (level ? roomFloorsOn(level, home.flooring) : []), [level, home.flooring]);
  const isOpen = panel.name === "flooring" && !isPaused && mode === "plan";

  function begin(): void {
    if (mode !== "plan") {
      changeMode("plan");
    }
    panel.open("flooring");
  }

  if (!isOpen || !level) {
    return { flooring: null, begin };
  }

  function lay(ids: string[], where: string): void {
    const edit = editToLay(itemAt(home.floors, home.shown ?? 0).storey, ids, inHand);
    say(homes.isPreview === true ? PREVIEW : perform(homes, edit, { finish: inHand, where }));
  }

  const flooring: FlooringControl = {
    rooms: rooms.filter(({ index }) => hasFloorToLay(itemAt(level.plan.rooms, index))),
    material,
    inHand,
    changeMaterial: (next) => {
      setMaterial(next);
      setInHand(firstOf(next));
    },
    choose: setInHand,
    onLay: (index) => {
      const { id, name } = itemAt(rooms, index);
      lay([id], describeRoom(name));
    },
    onLayAll: () =>
      lay(
        flooring.rooms.map(({ id }) => id),
        "every room",
      ),
  };
  return { flooring, begin };
}

function firstOf(material: FloorMaterial): Finish {
  return { material, color: itemAt(FLOOR_COLORS[material], 0).color };
}

function roomFloorsOn({ plan, storey }: Level, laid: Homes["home"]["flooring"]): RoomFloor[] {
  const ids = roomIdsOf(plan.rooms);
  return plan.rooms.map((room, index) => ({
    id: itemAt(ids, index),
    index,
    name: room.name,
    kind: room.kind,
    finish: finishAt(laid, floorPlaceOf(room, storey)),
  }));
}

function editToLay(floor: number, rooms: string[], finish: Finish | null): HomeEdit {
  return finish
    ? { name: "lay-floor", input: { floor, rooms, ...finish } }
    : { name: "remove-flooring", input: { floor, rooms } };
}

function perform(
  { edit, latest }: Homes,
  wanted: HomeEdit,
  { finish, where }: { finish: Finish | null; where: string },
): string {
  const before = latest().flooring;
  const refusal = edit(wanted);
  if (refusal) {
    return shortReason(refusal.message);
  }
  const has = finish ? finishName(finish) : "the usual floor";
  return asSentence(latest().flooring === before ? `${where} already has ${has}` : describeLaying(finish, where));
}
