import type { ReactNode } from "react";

import { FloorsIcon } from "../../Icons.tsx";
import type { DrawTool } from "../../stage/draw/drawing.ts";
import {
  DivideIcon,
  DoorIcon,
  EditRoomsIcon,
  FillInIcon,
  PassageIcon,
  RoomIcon,
  StairsIcon,
  WallIcon,
  WindowIcon,
} from "../ToolIcons.tsx";

export type BuildingTask = DrawTool | "stairs" | "floors";
type Wording = { label: string; detail: string; also: string; Icon: () => ReactNode };

export const BUILDING_TASKS: Record<BuildingTask, Wording> = {
  choose: {
    label: "Edit rooms",
    detail: "Click a room, a wall, a door or a window to change it. Drag it, or one of its ends, to move it.",
    also: "select move resize rename kind wall length thickness join copy remove",
    Icon: EditRoomsIcon,
  },
  room: {
    label: "Room",
    detail: "Drag from corner to corner, or click each corner and press Enter. Hold Alt to draw without snapping.",
    also: "add draw new space bedroom kitchen bathroom",
    Icon: RoomIcon,
  },
  wall: {
    label: "Wall",
    detail: "Drag from one end to the other. Type a length while you drag to set it.",
    also: "add draw partition",
    Icon: WallIcon,
  },
  divide: {
    label: "Divide",
    detail: "Draw a line across a room. It becomes a wall.",
    also: "split room in two",
    Icon: DivideIcon,
  },
  door: {
    label: "Door",
    detail: "Click a wall to put a door in it.",
    also: "add entrance front",
    Icon: DoorIcon,
  },
  window: {
    label: "Window",
    detail: "Click an outside wall to put a window in it.",
    also: "add glass light",
    Icon: WindowIcon,
  },
  passage: {
    label: "Passage",
    detail: "Click a wall between two rooms to open it, without a door.",
    also: "opening arch open plan",
    Icon: PassageIcon,
  },
  close: {
    label: "Fill in",
    detail: "Click a door, a window or a passage to turn it back into wall.",
    also: "close wall remove delete door window",
    Icon: FillInIcon,
  },
  stairs: {
    label: "Stairs",
    detail: "Join this floor to the one above. Click a room first to put them there.",
    also: "steps up level storey",
    Icon: StairsIcon,
  },
  floors: {
    label: "Floors",
    detail: "Add a floor, name it or take it away.",
    also: "add storey level upstairs basement rename",
    Icon: FloorsIcon,
  },
};

export function toolFor(task: BuildingTask): DrawTool {
  return task === "stairs" || task === "floors" ? "choose" : task;
}
