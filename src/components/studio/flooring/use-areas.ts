import { useMemo, useState } from "react";

import { changeHome } from "../../../lib/actions/perform.ts";
import { sketchOfLevel } from "../../../lib/draw/redraw-floors.ts";
import { shortReason } from "../../../lib/draw/short-reason.ts";
import { EMPTY_SKETCH } from "../../../lib/draw/sketch.ts";
import type { Level } from "../../../lib/house/level.ts";
import { finishName } from "../../../lib/plan/flooring/floor-colors.ts";
import type { Finish } from "../../../lib/plan/flooring/flooring.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { AreaDraft, AreaOnPlan, Areas, BuiltAreas } from "../../stage/areas/areas.ts";
import { panelId } from "../dock/use-open-panel.ts";
import { PREVIEW } from "../draw/use-walls.ts";
import type { HomeEdit } from "../home-history.ts";
import type { Homes } from "../use-homes.ts";
import { editForArea, wordsForArea } from "./edit-for-area.ts";
import { nameAreas } from "./name-areas.ts";

type AreasOptions = {
  homes: Homes;
  level: Level | null;
  finish: Finish;
  units: Units;
  say: (text: string) => void;
};
type Chosen = { area: string; corner: number | null };
export type FlooringTool = "rooms" | Areas["tool"];
export type AreasControl = {
  tool: FlooringTool;
  board: Areas | null;
  level: Level | null;
  changeTool: (tool: FlooringTool) => void;
  changeFinish: (finish: Finish) => void;
};

const NOTHING: AreaOnPlan[] = [];
const UNCHANGED = "The area stays as it is";
const REMOVED = "Removed the area";

export function useAreas({ homes, level, finish, units, say }: AreasOptions): AreasControl {
  const [tool, setTool] = useState<FlooringTool>("rooms");
  const [choice, setChoice] = useState<Chosen | null>(null);
  const [added, setAdded] = useState<string | null>(null);
  const { sketch, all } = useAreasOn(level, homes.home, units);
  const chosen = all.find(({ id }) => id === choice?.area) ?? null;
  const floor = level?.storey ?? 0;
  const perform = performerFor(homes, say);
  const choose = (area: string | null, corner: number | null = null): void =>
    setChoice(area === null ? null : { area, corner });

  function leave(): void {
    choose(null);
    focusPanel();
  }

  function draw(draft: AreaDraft): void {
    const id = draft.kind === "new" ? crypto.randomUUID() : draft.area;
    if (!perform(editForArea(floor, draft, { id, finish }), wordsForArea(draft, units))) {
      return;
    }
    const isSameShape = draft.kind === "reshape" && draft.corners.length === chosen?.corners.length;
    choose(id, isSameShape ? choice?.corner : null);
    if (draft.kind === "new") {
      setTool("edit");
      setAdded(id);
    }
  }

  const board: Areas | null =
    tool === "rooms"
      ? null
      : {
          tool,
          sketch,
          all,
          chosen: tool === "edit" ? chosen : null,
          corner: choice?.corner ?? null,
          added,
          onChoose: choose,
          onDraw: draw,
          onRemove: (area) => {
            if (perform({ name: "remove-flooring-areas", input: { floor, areas: [area] } }, REMOVED)) {
              leave();
            }
          },
          onLeave: leave,
          onSay: say,
          build: (draft) => build(homes, editForArea(floor, draft, { id: "draft", finish })),
        };
  return {
    tool,
    board,
    level,
    changeTool: setTool,
    changeFinish: (next) => {
      if (board?.chosen) {
        perform(editForFinish(floor, board.chosen.id, next), `Laid ${finishName(next)} in the area`);
      }
    },
  };
}

function useAreasOn(level: Level | null, { flooring }: Homes["home"], units: Units): Pick<Areas, "sketch" | "all"> {
  const sketch = useMemo(() => (level ? sketchOfLevel(level) : EMPTY_SKETCH), [level]);
  const all = useMemo(() => (level ? nameAreas(level, flooring, units) : NOTHING), [level, flooring, units]);
  return { sketch, all };
}

function editForFinish(floor: number, area: string, finish: Finish): HomeEdit {
  return { name: "change-flooring-area", input: { floor, area, ...finish } };
}

function performerFor({ edit, latest, isPreview = false }: Homes, say: (text: string) => void) {
  return (wanted: HomeEdit, done: string): boolean => {
    if (isPreview) {
      say(PREVIEW);
      return false;
    }
    const before = latest().flooring;
    const refusal = edit(wanted);
    const words = latest().flooring === before ? UNCHANGED : done;
    say(refusal ? shortReason(refusal.message) : words);
    return refusal === null;
  };
}

function build({ home }: Homes, edit: HomeEdit): BuiltAreas {
  const outcome = changeHome(home, edit);
  return outcome.refusal
    ? { flooring: null, refusal: outcome.refusal.message }
    : { flooring: outcome.home.flooring, refusal: null };
}

function focusPanel(): void {
  document.querySelector<HTMLElement>(`#${panelId("flooring")}`)?.focus();
}
