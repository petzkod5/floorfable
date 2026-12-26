import { Color } from "three";

import { colorAt, isSameSpot } from "../../../lib/plan/paint/coats.ts";
import type { Coat, PaintColor, PaintSpot, PaintTarget } from "../../../lib/plan/paint/coats.ts";
import { FOAM, HIGHLIGHT } from "../stage-colors.ts";
import { isAsking } from "./editing.ts";
import type { Choice, Editing, Paint } from "./editing.ts";

export type Preview = { at: PaintSpot; color: PaintColor; strength: number };

const TRYING = 1;
const IN_HAND = 0.55;
const HIGHLIGHTED = 0.5;

export function findPreview({ choice, editor }: Editing, aimed: PaintTarget | null): Preview | null {
  const isAiming = !isAsking(choice);
  const target = choice?.target ?? (isAiming || choice?.step === "wheel" ? aimed : null);
  if (!target) {
    return null;
  }
  const paint = isAiming ? editor.paint : paintTried(choice);
  return paint
    ? { at: target.at, color: paint.color, strength: isAiming ? IN_HAND : TRYING }
    : { at: target.at, color: HIGHLIGHT, strength: HIGHLIGHTED };
}

export function mixPaint(at: PaintSpot, coats: Coat[], preview: Preview | null): Color {
  const color = new Color(colorAt(coats, at) ?? FOAM);
  return preview && isSameSpot(preview.at, at) ? color.lerp(new Color(preview.color ?? FOAM), preview.strength) : color;
}

function paintTried(choice: Choice | null): Paint | null {
  return choice?.step === "colors" ? choice.trying : null;
}
