import { DomUtils, parseDocument } from "htmlparser2";

import { textOf } from "./html-text.ts";
import { tidy } from "./products/text.ts";

export type OptionSection = { choices: string[][]; text: string };

const RESTRICTIONS = /\brestrictions:\s*\[(?<list>[^\]]*)\]/u;
const QUOTED = /'(?<value>[^']*)'/gu;

export function optionSections(html: string): OptionSection[] {
  return DomUtils.findAll(() => true, parseDocument(html).children).flatMap((element) => {
    const list = RESTRICTIONS.exec(element.attribs["v-scope"] ?? "")?.groups?.list;
    return list === undefined ? [] : [{ choices: readChoices(list), text: textOf([element]) }];
  });
}

export function textForOption(sections: readonly OptionSection[], title: string | null): string {
  const chosen = (title ?? "").split(" / ").map((choice) => simplify(choice));
  return sections
    .filter(({ choices }) => isFor(choices, chosen))
    .map(({ text }) => text)
    .join("\n");
}

function readChoices(list: string): string[][] {
  return [...list.matchAll(QUOTED)].map(({ groups }) =>
    (groups?.value ?? "")
      .split(",")
      .map((choice) => simplify(choice))
      .filter((choice) => choice.length > 0),
  );
}

function isFor(choices: readonly string[][], chosen: readonly string[]): boolean {
  const [first = []] = choices;
  return (
    first.length > 0 &&
    choices.every((allowed, position) => allowed.length === 0 || allowed.includes(chosen[position] ?? ""))
  );
}

function simplify(choice: string): string {
  return tidy(choice)
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, " ")
    .trim();
}
