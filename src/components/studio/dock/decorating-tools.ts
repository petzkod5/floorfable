import { FurnitureIcon, PaintIcon } from "../../Icons.tsx";
import { inHandOf } from "../../stage/hand/carrying.ts";
import { groundFloor } from "../home.ts";
import type { Source } from "../plan/use-browsing.ts";
import { ApplianceIcon, BathroomIcon, CabinetIcon, FlooringIcon, SelectIcon, StoreIcon } from "../ToolIcons.tsx";
import type { ToolParts } from "./tool-parts.ts";
import type { Tool } from "./tool.ts";

type Wording = Pick<Tool, "label" | "detail" | "also" | "Icon">;

export const SOURCE_NAMES: Record<Source, Wording> = {
  simple: {
    label: "Furniture",
    detail: "Sofas, beds, tables and lamps",
    also: "furnish add piece",
    Icon: FurnitureIcon,
  },
  cabinets: {
    label: "Cabinets",
    detail: "Base, wall and tall ones, with countertops",
    also: "kitchen counter island cupboard drawers wall oven cooktop",
    Icon: CabinetIcon,
  },
  appliances: {
    label: "Appliances",
    detail: "Fridges, ranges and dishwashers in real sizes",
    also: "kitchen refrigerator freezer stove oven cooker cooktop dishwasher wall oven microwave hood",
    Icon: ApplianceIcon,
  },
  bathroom: {
    label: "Bathroom",
    detail: "Vanities, medicine cabinets, showers and bathtubs in real sizes",
    also: "bath bathtub tub vanity vanities washbasin sink basin tap faucet medicine mirror cabinet shower walk-in enclosure bench seat screen tile sliding hinged door",
    Icon: BathroomIcon,
  },
  stores: {
    label: "Stores",
    detail: "Real products, with prices",
    also: "shop buy product furniture",
    Icon: StoreIcon,
  },
};

export function decoratingTools(parts: ToolParts): Record<"select" | "paint" | "flooring" | Source, Tool> {
  const { panel, painting, homes } = parts;
  const isPainting = painting.isOn && homes.mode !== "plan";
  return {
    select: {
      label: "Select",
      detail: "Click a piece of furniture to change it, or drag it to move it",
      also: "move pointer cursor arrow furniture turn",
      shortcut: null,
      Icon: SelectIcon,
      isOn: (panel.name === null || panel.name === "home" || panel.name === "tools") && !isPainting,
      use: () => {
        painting.putAway();
        panel.close();
      },
    },
    simple: { ...sourceTool("simple", parts), shortcut: isTurningPiece(parts) ? null : "Q" },
    cabinets: sourceTool("cabinets", parts),
    appliances: sourceTool("appliances", parts),
    bathroom: sourceTool("bathroom", parts),
    stores: sourceTool("stores", parts),
    paint: {
      label: "Paint",
      detail: "Choose a color and click a wall",
      also: "color colour wall ceiling door frame",
      shortcut: "X",
      Icon: PaintIcon,
      isOn: isPainting,
      needs3d: true,
      use: () => {
        panel.close();
        paint(parts);
      },
    },
    flooring: flooringTool(parts),
  };
}

function flooringTool({ panel, painting, layingFloors: { flooring, begin } }: ToolParts): Tool {
  return {
    label: "Flooring",
    detail: "Choose a material and click a room, or draw an area",
    also: "wood tile concrete carpet floor area color colour material oak parquet",
    shortcut: null,
    Icon: FlooringIcon,
    isOn: flooring !== null,
    use: () => {
      painting.putAway();
      if (flooring) {
        panel.close();
      } else {
        begin();
      }
    },
  };
}

function sourceTool(source: Source, { homes, panel, painting, adding }: ToolParts): Tool {
  const isOn = panel.name === "add" && adding.browsing.now.source === source;
  return {
    ...SOURCE_NAMES[source],
    shortcut: null,
    isOn,
    needsMouse: true,
    use: () => {
      if (isOn) {
        panel.close();
        return;
      }
      if (homes.mode !== "walk") {
        painting.putAway();
      }
      if (homes.mode === "model") {
        homes.changeMode("plan");
      }
      adding.browse(source);
    },
  };
}

function isTurningPiece({ homes, panel, arranging }: ToolParts): boolean {
  return homes.mode === "walk" && inHandOf(arranging) !== null && panel.name !== "add";
}

function paint({ homes, painting }: ToolParts): void {
  const { home, mode, changeMode, changeFloor } = homes;
  if (mode === "plan") {
    changeMode("model");
    painting.start();
    return;
  }
  if (home.shown === null) {
    changeFloor(groundFloor(home));
  }
  painting.toggle();
}
