import { useEffect, useEffectEvent, useState } from "react";

import { withMeasure } from "../../../lib/draw/wall-draft.ts";
import { parseLength } from "../../../lib/plan/units.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { isOpeningDraft, isWallDraft } from "./drawing.ts";
import type { Draft } from "./drawing.ts";

type TypedLength = { draft: Draft | null; typed: string; forget: () => void };

const PART_OF_LENGTH = /^[\d.,'"′″ cmftin]$/u;
const FIRST = /^[\d.,]$/u;

export function useTypedLength(drawn: Draft | null, units: Units, finish: (draft: Draft) => void): TypedLength {
  const [typed, setTyped] = useState("");
  const isMeasured = drawn !== null && (isWallDraft(drawn) || (isOpeningDraft(drawn) && drawn.kind !== "opening"));
  const draft = measured(drawn, typed, units);

  const press = useEffectEvent((event: KeyboardEvent) => {
    const next = typeKey(event, typed);
    if (next === null) {
      return;
    }
    event.preventDefault();
    event.stopPropagation();
    if (event.key === "Enter" && draft) {
      finish(draft);
    } else {
      setTyped(next);
    }
  });
  useEffect(() => {
    if (!isMeasured) {
      return;
    }
    const listener = (event: KeyboardEvent): void => press(event);
    globalThis.addEventListener("keydown", listener, true);
    return () => globalThis.removeEventListener("keydown", listener, true);
  }, [isMeasured]);

  return { draft, typed, forget: () => setTyped("") };
}

function measured(drawn: Draft | null, typed: string, units: Units): Draft | null {
  const meters = typed === "" ? null : parseLength(typed, units);
  if (!drawn || meters === null) {
    return drawn;
  }
  if (isWallDraft(drawn)) {
    return withMeasure(drawn, meters);
  }
  return drawn.kind === "opening-move" || drawn.kind === "opening-end" ? { ...drawn, width: meters } : drawn;
}

export function typeKey({ key, ctrlKey, metaKey }: KeyboardEvent, typed: string): string | null {
  if (ctrlKey || metaKey) {
    return null;
  }
  if (key === "Enter") {
    return typed;
  }
  if (key === "Backspace") {
    return typed.slice(0, -1);
  }
  return (typed === "" ? FIRST : PART_OF_LENGTH).test(key) ? typed + key : null;
}
