import type { Change, Refusal } from "../../../lib/actions/action.ts";
import { performAction } from "../../../lib/actions/perform.ts";
import type { ActionResult, Wanted } from "../../../lib/assistant/conversation.ts";
import { isStudioTool } from "../../../lib/assistant/studio-tools.ts";
import { describeFurniture } from "../../../lib/home/describe-furniture.ts";
import type { PieceDescription } from "../../../lib/home/describe-furniture.ts";
import { northOf } from "../../../lib/home/describe-home.ts";
import type { OpenHome } from "../../../lib/home/home.ts";
import { compassFor } from "../../../lib/home/where-in-room.ts";
import { AppError } from "../../app-error.ts";
import type { Bench } from "./bench.ts";
import { runStudioTool } from "./run-studio-tool.ts";
import { answerWith, refuseWith } from "./tool-answer.ts";
import type { ToolAnswer } from "./tool-answer.ts";

type Words = { looked: string; refused: string };

const PLACED = new Set(["add-furniture", "move-furniture", "swap-furniture"]);
const UNKNOWN: Words = { looked: "Looked something up", refused: "Couldn't do one of the steps" };
const WORDS = new Map<string, Words>([
  ["describe-home", { looked: "Looked at the home", refused: "Couldn't find what it looked for" }],
  ["find-free-places", { looked: "Looked for a free place", refused: "Couldn't look for a free place there" }],
  ["add-furniture", { ...UNKNOWN, refused: "Couldn't put new furniture there" }],
  ["move-furniture", { ...UNKNOWN, refused: "Couldn't move furniture there" }],
  ["turn-furniture", { ...UNKNOWN, refused: "Couldn't turn furniture that way" }],
  ["swap-furniture", { ...UNKNOWN, refused: "Couldn't swap furniture there" }],
  ["remove-furniture", { ...UNKNOWN, refused: "Couldn't take furniture out" }],
  ["put-back-furniture", { ...UNKNOWN, refused: "Couldn't bring back the automatic layout" }],
  ["paint", { ...UNKNOWN, refused: "Couldn't paint that" }],
  ["remove-paint", { ...UNKNOWN, refused: "Couldn't take the paint off" }],
  ["change-roof", { ...UNKNOWN, refused: "Couldn't change the roof" }],
  ["check-home", { looked: "Checked the ways, windows and sizes", refused: "Couldn't check the home" }],
  ["draw-floor", { ...UNKNOWN, refused: "Couldn't draw that floor" }],
  ["copy-floor", { ...UNKNOWN, refused: "Couldn't copy that floor" }],
  ["rename-floor", { ...UNKNOWN, refused: "Couldn't rename that floor" }],
  ["remove-floor", { ...UNKNOWN, refused: "Couldn't take that floor out" }],
  ["add-rooms", { ...UNKNOWN, refused: "Couldn't add those rooms" }],
  ["change-rooms", { ...UNKNOWN, refused: "Couldn't change those rooms" }],
  ["remove-rooms", { ...UNKNOWN, refused: "Couldn't take those rooms out" }],
  ["divide-room", { ...UNKNOWN, refused: "Couldn't divide that room" }],
  ["join-rooms", { ...UNKNOWN, refused: "Couldn't join those rooms" }],
  ["move-room", { ...UNKNOWN, refused: "Couldn't move that room" }],
  ["copy-room", { ...UNKNOWN, refused: "Couldn't copy that room" }],
  ["add-openings", { ...UNKNOWN, refused: "Couldn't put a door or window there" }],
  ["change-opening", { ...UNKNOWN, refused: "Couldn't change that door or window" }],
  ["remove-openings", { ...UNKNOWN, refused: "Couldn't take out that door or window" }],
  ["add-stairs", { ...UNKNOWN, refused: "Couldn't put stairs there" }],
  ["remove-stairs", { ...UNKNOWN, refused: "Couldn't take out those stairs" }],
  ["rename-home", { ...UNKNOWN, refused: "Couldn't rename the home" }],
  ["change-units", { ...UNKNOWN, refused: "Couldn't change the units" }],
  ["search-store-furniture", { ...UNKNOWN, refused: "Couldn't search the stores" }],
  ["list-fables", { ...UNKNOWN, refused: "Couldn't look at the list of Fables" }],
  ["look-at-plan", { ...UNKNOWN, refused: "Couldn't look at the plan" }],
  ["change-sunlight", { ...UNKNOWN, refused: "Couldn't change the sunlight" }],
]);

export async function performWanted({ id, name, input }: Wanted, bench: Bench): Promise<ActionResult> {
  try {
    const answer = isStudioTool(name) ? await runStudioTool(name, input, bench) : act(name, input, bench);
    return { id, ...answer };
  } catch (error) {
    bench.signal.throwIfAborted();
    return { id, ...refuseWith((WORDS.get(name) ?? UNKNOWN).refused, explain(error)) };
  }
}

function act(name: string, input: unknown, bench: Bench): ToolAnswer {
  const words = WORDS.get(name) ?? UNKNOWN;
  const outcome = performAction(bench.opened(), name, input);
  if (outcome.kind === "refused") {
    return refuseWith(describeRefused(outcome.refusal, words), outcome.refusal.message);
  }
  if (outcome.kind === "answered") {
    return answerWith("looked", words.looked, outcome.answer);
  }
  const { opened, change, hasEffect } = outcome;
  if (!hasEffect) {
    return answerWith("looked", "Nothing had to change for that", { done: null, note: "It was like that already." });
  }
  bench.take(bench.message, opened, change);
  const pieces = changedPieces(opened, change);
  return answerWith("done", describeDone(name, change, pieces), { done: change.words, floor: change.storey, pieces });
}

function describeRefused({ message, inTheWay }: Refusal, { refused }: Words): string {
  return inTheWay ? message : refused;
}

function describeDone(name: string, { words }: Change, [piece]: PieceDescription[]): string {
  return piece && PLACED.has(name) ? `${words} ${piece.where}` : words;
}

function changedPieces({ home, view }: OpenHome, { storey, ids }: Change): PieceDescription[] {
  const level = home.house.levels.find((one) => one.storey === storey);
  const changed = new Set(ids);
  return level
    ? describeFurniture(home, level, compassFor(northOf(view.sun))).filter((piece) => changed.has(piece.id))
    : [];
}

function explain(error: unknown): string {
  if (error instanceof AppError) {
    return error.message;
  }
  console.error(error);
  return "Something went wrong in the app. Try it another way, or tell the person.";
}
