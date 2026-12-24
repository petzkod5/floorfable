import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { MAX_FABLES } from "../../lib/fable.ts";
import { SaveFable } from "./SaveFable.tsx";

const nothing = (): void => undefined;

function render(isSaved: boolean, isFull: boolean): string {
  const fables = Array.from({ length: isFull ? MAX_FABLES : 1 }, (_, index) => ({
    id: String(index),
    title: "Flat",
    updatedAt: 0,
  }));
  const saved = { fables, message: null, isWorking: false, save: nothing };
  return renderToStaticMarkup(createElement(SaveFable, { title: "Flat", busy: false, isSaved, saved }));
}

function buttonsOff(html: string): string[] {
  return [...html.matchAll(/<button[^>]*disabled=""[^>]*>(?<label>[^<]*)</gu)].map(
    ({ groups }) => groups?.["label"] ?? "",
  );
}

describe("saving when all 50 Fables are used", () => {
  it("turns off whatever would make another, and says to delete one first", () => {
    const unsaved = render(false, true);
    const saved = render(true, true);

    expect([buttonsOff(unsaved), buttonsOff(saved)]).toStrictEqual([["Save as a Fable"], ["Save a copy"]]);
    expect(unsaved).toContain("all 50 Fables. Delete one first");
    expect(saved).toContain("all 50 Fables. Delete one first");
  });

  it("turns nothing off while there is room", () => {
    const pages = [render(false, false), render(true, false)];

    expect(pages.flatMap((html) => buttonsOff(html))).toStrictEqual([]);
    expect(pages.join("")).not.toContain("Delete one");
  });
});
