import { RoofIcon } from "../../Icons.tsx";
import { BUILDING_TASKS } from "../draw/building-tasks.ts";
import type { BuildingTask } from "../draw/building-tasks.ts";
import { opening } from "./tool-parts.ts";
import type { ToolParts } from "./tool-parts.ts";
import type { Tool } from "./tool.ts";

export function buildingTools(parts: ToolParts): Record<BuildingTask | "roof", Tool> {
  const { desk, painting, panel } = parts;
  const { drawing, begin } = desk;
  const isEmpty = drawing?.isEmpty === true;
  const now = isEmpty ? "room" : drawing?.task;

  const toBuild = (task: BuildingTask): Tool => ({
    ...BUILDING_TASKS[task],
    shortcut: null,
    isOn: panel.name === "draw" && now === task,
    ...(isEmpty && task !== "room" && { isOff: true, whyOff: "Once a room is drawn" }),
    use: () => {
      painting.putAway();
      begin(task);
    },
  });

  return {
    choose: toBuild("choose"),
    room: toBuild("room"),
    wall: toBuild("wall"),
    divide: toBuild("divide"),
    door: toBuild("door"),
    window: toBuild("window"),
    passage: toBuild("passage"),
    close: toBuild("close"),
    stairs: toBuild("stairs"),
    floors: toBuild("floors"),
    roof: {
      label: "Roof",
      detail: "Its shape, its ridge and how steep it is",
      also: "gable hip flat pitch outside",
      shortcut: null,
      Icon: RoofIcon,
      needs3d: true,
      ...opening(parts, "roof"),
    },
  };
}
