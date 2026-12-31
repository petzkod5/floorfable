import type { ReactNode } from "react";

import { isOpenBelow } from "../../../lib/house/level.ts";
import { FURNITURE_TYPES } from "../../../lib/plan/furniture/catalog.ts";
import { nameOfType } from "../../../lib/plan/furniture/describe-arranging.ts";
import { newPiece } from "../../../lib/plan/furniture/new-piece.ts";
import { FurnitureIcon, PlanIcon, RoomsIcon } from "../../Icons.tsx";
import type { ToolKey } from "../dock/studio-tools.ts";
import type { StudioParts } from "../studio-parts.ts";
import { isMatch, TOOL_GROUPS, wordsOf } from "./tool-groups.ts";

export type Found = {
  id: string;
  label: string;
  detail: string;
  where: string;
  Icon: () => ReactNode;
  isOff?: boolean;
  run: () => void;
};
type Findable = Found & { also: string };

const MOST = 12;
const IN_DOCK: readonly ToolKey[] = ["plan", "model", "walk", "undo", "redo"];

export function findInStudio(query: string, studio: StudioParts, hasMouse: boolean): Found[] {
  const [first = ""] = wordsOf(query);
  const startsWithIt = ({ label }: Found): number => (label.toLowerCase().startsWith(first) ? 0 : 1);
  const things = [...planPicture(studio), ...(hasMouse ? pieces(studio) : []), ...rooms(studio)];
  return [
    ...tools(studio, hasMouse).filter((tool) => isMatch(tool, query)),
    ...things.filter((thing) => isMatch({ ...thing, detail: "" }, query)),
  ]
    .toSorted((one, other) => startsWithIt(one) - startsWithIt(other))
    .slice(0, MOST);
}

function tools({ toolbox }: StudioParts, hasMouse: boolean): Findable[] {
  const find = (key: ToolKey, where: string): Findable[] => {
    const { label, detail, also = "", Icon, isOff = false, needsMouse, use } = toolbox(key);
    const isHere = hasMouse || needsMouse !== true;
    return isHere ? [{ id: key, label, detail, also, where, Icon, isOff, run: use }] : [];
  };
  return [
    ...TOOL_GROUPS.flatMap(({ label, keys }) => keys.flatMap((key) => find(key, label))),
    ...IN_DOCK.flatMap((key) => find(key, "Dock")),
  ];
}

function planPicture({ menu }: StudioParts): Findable[] {
  return [
    {
      id: "plan picture",
      label: "Plan picture",
      detail: "Your drawing, with what was found on it",
      also: "upload scan drawing read again",
      where: "This home",
      Icon: PlanIcon,
      run: () => menu.openAt("plan"),
    },
  ];
}

function pieces({ adding }: StudioParts): Findable[] {
  return FURNITURE_TYPES.map((type) => ({
    id: `piece ${type}`,
    label: nameOfType(type),
    detail: "Click where it should stand",
    also: "furniture",
    where: "Furniture",
    Icon: FurnitureIcon,
    run: () => adding.onHoldOnPlan(newPiece(type)),
  }));
}

function rooms({ homes: { home }, goToRoom }: StudioParts): Findable[] {
  return home.floors.flatMap(({ name, plan }, floor) =>
    plan.rooms.flatMap((room, index) =>
      isOpenBelow(room)
        ? []
        : [
            {
              id: `room ${floor} ${index}`,
              label: room.name,
              detail: `Go there, on ${name}`,
              also: "room",
              where: "Room",
              Icon: RoomsIcon,
              run: () => goToRoom({ floor, room: index }),
            },
          ],
    ),
  );
}
