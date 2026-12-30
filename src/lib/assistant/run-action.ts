import type { Change, Refusal } from "../actions/action.ts";
import { performAction } from "../actions/perform.ts";
import { describeFurniture } from "../home/describe-furniture.ts";
import type { PieceDescription } from "../home/describe-furniture.ts";
import { northOf } from "../home/describe-home.ts";
import type { OpenHome } from "../home/home.ts";
import { compassFor } from "../home/where-in-room.ts";
import { answerWith, refuseWith } from "./tool-answer.ts";
import type { ToolAnswer } from "./tool-answer.ts";

type Ran = { answer: ToolAnswer; changed: { opened: OpenHome; change: Change } | null };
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
  ["restyle-cabinets", { ...UNKNOWN, refused: "Couldn't change those cabinets" }],
  ["restyle-appliances", { ...UNKNOWN, refused: "Couldn't change those appliances" }],
  ["restyle-showers", { ...UNKNOWN, refused: "Couldn't change those showers" }],
  ["remove-furniture", { ...UNKNOWN, refused: "Couldn't take furniture out" }],
  ["put-back-furniture", { ...UNKNOWN, refused: "Couldn't bring back the automatic layout" }],
  ["paint", { ...UNKNOWN, refused: "Couldn't paint that" }],
  ["remove-paint", { ...UNKNOWN, refused: "Couldn't take the paint off" }],
  ["lay-floor", { ...UNKNOWN, refused: "Couldn't lay that floor" }],
  ["remove-flooring", { ...UNKNOWN, refused: "Couldn't put the usual floor back" }],
  ["add-flooring-area", { ...UNKNOWN, refused: "Couldn't lay that area" }],
  ["change-flooring-area", { ...UNKNOWN, refused: "Couldn't change that area" }],
  ["remove-flooring-areas", { ...UNKNOWN, refused: "Couldn't remove that area" }],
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
  ["move-wall", { ...UNKNOWN, refused: "Couldn't move that wall" }],
  ["move-wall-end", { ...UNKNOWN, refused: "Couldn't move the end of that wall" }],
  ["resize-wall", { ...UNKNOWN, refused: "Couldn't change the length of that wall" }],
  ["add-wall", { ...UNKNOWN, refused: "Couldn't add a wall there" }],
  ["change-wall", { ...UNKNOWN, refused: "Couldn't change that wall" }],
  ["remove-wall", { ...UNKNOWN, refused: "Couldn't take that wall out" }],
  ["add-openings", { ...UNKNOWN, refused: "Couldn't put a door or window there" }],
  ["change-opening", { ...UNKNOWN, refused: "Couldn't change that door or window" }],
  ["remove-openings", { ...UNKNOWN, refused: "Couldn't take out that door or window" }],
  ["choose-front-door", { ...UNKNOWN, refused: "Couldn't make that the front door" }],
  ["add-stairs", { ...UNKNOWN, refused: "Couldn't put stairs there" }],
  ["remove-stairs", { ...UNKNOWN, refused: "Couldn't take out those stairs" }],
  ["rename-home", { ...UNKNOWN, refused: "Couldn't rename the home" }],
  ["change-units", { ...UNKNOWN, refused: "Couldn't change the units" }],
  ["search-store-furniture", { ...UNKNOWN, refused: "Couldn't search the stores" }],
  ["list-fables", { ...UNKNOWN, refused: "Couldn't look at the list of Fables" }],
  ["look-at-plan", { ...UNKNOWN, refused: "Couldn't look at the plan" }],
  ["change-sunlight", { ...UNKNOWN, refused: "Couldn't change the sunlight" }],
]);

export function runAction(opened: OpenHome, name: string, input: unknown): Ran {
  const words = WORDS.get(name) ?? UNKNOWN;
  const outcome = performAction(opened, name, input);
  if (outcome.kind === "refused") {
    return unchanged(refuseWith(describeRefused(outcome.refusal, words), outcome.refusal.message));
  }
  if (outcome.kind === "answered") {
    return unchanged(answerWith("looked", words.looked, outcome.answer));
  }
  const { opened: after, change, hasEffect } = outcome;
  if (!hasEffect) {
    return unchanged(
      answerWith("looked", "Nothing had to change for that", { done: null, note: "It was like that already." }),
    );
  }
  const pieces = changedPieces(after, change);
  const facts = { done: change.words, floor: change.storey, pieces };
  return { answer: answerWith("done", describeDone(name, change, pieces), facts), changed: { opened: after, change } };
}

export function refuseAfterError(name: string, reason: string): ToolAnswer {
  return refuseWith((WORDS.get(name) ?? UNKNOWN).refused, reason);
}

function unchanged(answer: ToolAnswer): Ran {
  return { answer, changed: null };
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
    ? describeFurniture(home, level, compassFor(northOf(view.sun)), view.units).filter((piece) => changed.has(piece.id))
    : [];
}
