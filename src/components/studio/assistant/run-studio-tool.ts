import type { z } from "zod";

import { findLevel, findRoom } from "../../../lib/actions/find.ts";
import { STUDIO_TOOLS } from "../../../lib/assistant/studio-tools.ts";
import type { StudioToolName } from "../../../lib/assistant/studio-tools.ts";
import { answerWith, refuseWith } from "../../../lib/assistant/tool-answer.ts";
import type { ToolAnswer } from "../../../lib/assistant/tool-answer.ts";
import { itemAt } from "../../../lib/item-at.ts";
import { isDrawnHere } from "../../../lib/picture.ts";
import type { Bench } from "./bench.ts";
import { listFables, offerFable } from "./offer-fable.ts";
import { drawPlanPicture } from "./plan-picture.ts";
import { searchStores } from "./search-stores.ts";

type Input<Name extends StudioToolName> = z.output<(typeof STUDIO_TOOLS)[Name]["input"]>;
type Runner = (input: unknown, bench: Bench) => Promise<ToolAnswer>;

const NO_3D = "This browser can't show 3D here, so there's only the plan.";
const NOT_UNDERSTOOD = "Couldn't do one of the steps";

const RUNNERS: Record<StudioToolName, Runner> = {
  "show-view": checked(STUDIO_TOOLS["show-view"], showView),
  "go-to-room": checked(STUDIO_TOOLS["go-to-room"], goToRoom),
  "look-at-plan": checked(STUDIO_TOOLS["look-at-plan"], lookAtPlan),
  undo: checked(STUDIO_TOOLS.undo, (_, bench) => stepThrough(bench.undo(), "There's nothing to undo.")),
  redo: checked(STUDIO_TOOLS.redo, (_, bench) => stepThrough(bench.redo(), "There's nothing to bring back.")),
  "search-store-furniture": checked(STUDIO_TOOLS["search-store-furniture"], searchStores),
  "list-fables": checked(STUDIO_TOOLS["list-fables"], async (_, bench) => listFables(bench)),
  "offer-to-read-plan-again": checked(STUDIO_TOOLS["offer-to-read-plan-again"], offerReading),
  "offer-to-open-fable": checked(STUDIO_TOOLS["offer-to-open-fable"], async (input, bench) =>
    offerFable("open", input, bench),
  ),
  "offer-to-delete-fable": checked(STUDIO_TOOLS["offer-to-delete-fable"], async (input, bench) =>
    offerFable("delete", input, bench),
  ),
};

export async function runStudioTool(name: StudioToolName, input: unknown, bench: Bench): Promise<ToolAnswer> {
  return RUNNERS[name](input, bench);
}

function checked<Schema extends z.ZodType>(
  { input: schema }: { input: Schema },
  run: (input: z.output<Schema>, bench: Bench) => ToolAnswer | Promise<ToolAnswer>,
): Runner {
  return async (input, bench) => {
    const { data, error } = schema.safeParse(input);
    return error ? refuseWith(NOT_UNDERSTOOD, `That input is wrong. ${error.message}`) : run(data, bench);
  };
}

function showView({ view }: Input<"show-view">, bench: Bench): ToolAnswer {
  if (view !== "plan" && !bench.has3d) {
    return refuseWith("Couldn't show 3D", NO_3D);
  }
  bench.showView(view);
  const words = { plan: "Showed the plan", model: "Showed the model", walk: "Started a walk" }[view];
  return answerWith("done", words, { shown: view });
}

function goToRoom({ floor, room }: Input<"go-to-room">, bench: Bench): ToolAnswer {
  const { home } = bench.opened();
  const on = findLevel(home, floor);
  if (on.refusal) {
    return refuseWith("Couldn't find that floor", on.refusal.message);
  }
  const found = findRoom(on.level, room);
  if (found.refusal) {
    return refuseWith("Couldn't find that room", found.refusal.message);
  }
  bench.goToRoom({ floor: home.house.levels.indexOf(on.level), room: found.index });
  return answerWith("done", `Went to ${found.room.name}`, { wentTo: room });
}

async function lookAtPlan({ floor }: Input<"look-at-plan">, bench: Bench): Promise<ToolAnswer> {
  const { home, view } = bench.opened();
  const found = findLevel(home, floor);
  if (found.refusal) {
    return refuseWith("Couldn't find that floor", found.refusal.message);
  }
  const { picture, legend } = await drawPlanPicture({ home, level: found.level, units: view.units });
  return { ...answerWith("looked", `Looked at the plan of ${found.level.name}`, legend), picture };
}

function stepThrough(words: string | null, nothing: string): ToolAnswer {
  return words === null ? refuseWith(nothing, nothing) : answerWith("done", words, { done: words });
}

function offerReading({ floor }: Input<"offer-to-read-plan-again">, bench: Bench): ToolAnswer {
  const { home } = bench.opened();
  const found = findLevel(home, floor);
  if (found.refusal) {
    return refuseWith("Couldn't find that floor", found.refusal.message);
  }
  const { picture, name, raw } = itemAt(home.floors, home.house.levels.indexOf(found.level));
  if (isDrawnHere(picture)) {
    return refuseWith("There's no plan to read for that floor", `${name} was drawn here, so it has no plan to read.`);
  }
  bench.offer({ kind: "read-again", picture, name, isRedrawn: raw.fixed?.isRedrawn === true });
  return answerWith("done", `Offered to read the plan of ${name} again`, {
    shown: "A button. Nothing has been read. The person decides.",
  });
}
