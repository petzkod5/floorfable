import { footprint } from "../box.ts";
import type { ScoredGroup } from "./placing.ts";
import { canStandTogether } from "./room-to-furnish.ts";
import type { Placed } from "./room-to-furnish.ts";
import { spaceToUse } from "./space-to-use.ts";

type Choice = { placed: Placed[]; score: number };

const NOTHING_YET: Choice = { placed: [], score: 0 };

export function groupsTogether(choicesInOrder: ScoredGroup[][]): ScoredGroup[] {
  const lists = choicesInOrder.map((groups) =>
    groups.map((group) => toChoice(group)).toSorted((first, second) => second.score - first.score),
  );
  const last = lists.pop() ?? [];
  let chosen = [NOTHING_YET];
  for (const choices of lists) {
    chosen = chosen.flatMap((choice) => allBeside(choice, choices));
  }
  return chosen
    .flatMap((choice) => bestBeside(choice, last))
    .map(({ placed, score }) => ({ pieces: placed.map(({ piece }) => piece), score }));
}

function toChoice({ pieces, score }: ScoredGroup): Choice {
  return { placed: pieces.map((piece) => ({ piece, box: footprint(piece), space: spaceToUse(piece) })), score };
}

function allBeside(chosen: Choice, choices: Choice[]): Choice[] {
  return choices.filter((choice) => fitBeside(chosen, choice)).map((choice) => join(chosen, choice));
}

function bestBeside(chosen: Choice, choices: Choice[]): Choice[] {
  const best = choices.find((choice) => fitBeside(chosen, choice));
  return best ? [join(chosen, best)] : [];
}

function fitBeside(first: Choice, second: Choice): boolean {
  return first.placed.every((one) => second.placed.every((other) => canStandTogether(one, other)));
}

function join(first: Choice, second: Choice): Choice {
  return { placed: [...first.placed, ...second.placed], score: first.score + second.score };
}
