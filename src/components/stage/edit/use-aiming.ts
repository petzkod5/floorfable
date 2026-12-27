import { useThree } from "@react-three/fiber";
import type { ThreeEvent } from "@react-three/fiber";
import { useEffect, useMemo, useRef, useState } from "react";

import type { PaintTarget } from "../../../lib/plan/paint/coats.ts";
import { isHeldBy } from "../use-mouse-look.ts";
import { isAsking, isPointing } from "./editing.ts";
import type { Editing } from "./editing.ts";
import { paintCursor } from "./paint-cursor.ts";
import { findPreview } from "./preview.ts";
import type { Preview } from "./preview.ts";
import { useCenterAim } from "./use-center-aim.ts";

type PointerHit = ThreeEvent<PointerEvent>;
export type FindTarget = (hit: PointerHit) => PaintTarget | null;
type PointerHandlers = Record<"move" | "press" | "release", (hit: PointerHit) => void> & { leave: () => void };
type Press = { clientX: number; clientY: number; wasChoosing: boolean };
type Click = { hit: PointerHit; target: PaintTarget; wasChoosing: boolean };

export type PointAt = (find: FindTarget) => PointerHandlers;
export type Aiming = { preview: Preview | null; pointAt: PointAt | null };

const ARM_REACH = 3;
const LONGEST_CLICK = 5;
const RIGHT_BUTTON = 2;

export function useAiming(editing: Editing | null, walking: boolean): Aiming {
  const canvas = useThree(({ gl }) => gl.domElement);
  const [aimed, setAimed] = useState<PaintTarget | null>(null);
  const press = useRef<Press | null>(null);
  const isEditing = editing !== null && isPointing(editing);
  const aimedAt = editing?.aimedAt;
  const preview = useMemo(() => editing && findPreview(editing, aimed), [editing, aimed]);
  useCenterAim(isEditing, walking);
  useCursor(canvas, editing, aimed);
  useEffect(() => {
    if (!isEditing || !aimedAt) {
      return;
    }
    return () => {
      aimedAt.current = null;
      setAimed(null);
    };
  }, [isEditing, aimedAt]);

  function pointIn(now: Editing, find: FindTarget): PointerHandlers {
    const findInReach = (hit: PointerHit): PaintTarget | null =>
      !walking || now.editor.paint || hit.distance <= ARM_REACH ? find(hit) : null;
    const aim = (target: PaintTarget | null): void => {
      now.aimedAt.current = target;
      setAimed(target);
    };
    return {
      move: (hit) => {
        hit.stopPropagation();
        aim(isHovering(hit) || isHeldBy(canvas) ? findInReach(hit) : null);
      },
      leave: () => aim(null),
      press: (hit) => {
        hit.stopPropagation();
        press.current = { clientX: hit.clientX, clientY: hit.clientY, wasChoosing: isAsking(now.choice) };
      },
      release: (hit) => {
        hit.stopPropagation();
        const start = press.current;
        press.current = null;
        const target = start && isClick(start, hit) ? findInReach(hit) : null;
        if (start && target) {
          act(now, { hit, target, wasChoosing: start.wasChoosing }, { walking, isMouseHeld: isHeldBy(canvas) });
        }
      },
    };
  }

  return { preview, pointAt: isEditing ? (find) => pointIn(editing, find) : null };
}

function useCursor(canvas: HTMLCanvasElement, editing: Editing | null, aimed: PaintTarget | null): void {
  const paint = editing?.editor.paint;
  const cursor = paint ? paintCursor(paint.color) : "pointer";
  const isShown = aimed !== null;
  useEffect(() => {
    canvas.style.cursor = isShown ? cursor : "";
    return () => {
      canvas.style.cursor = "";
    };
  }, [canvas, isShown, cursor]);
}

function act(
  { editor, onChoice }: Editing,
  { hit, target, wasChoosing }: Click,
  { walking, isMouseHeld }: { walking: boolean; isMouseHeld: boolean },
): void {
  const isPlainClick = hit.button === 0 && !hit.ctrlKey && !wasChoosing;
  if (isPlainClick && editor.paint) {
    editor.onPaint(target);
  } else if (!isMouseHeld && (asksForMenu(hit) || (isPlainClick && opensOnPlainClick(hit, walking)))) {
    const { offsetX: left, offsetY: top } = hit.nativeEvent;
    onChoice({ step: "menu", target, place: { left, top } });
  }
}

function asksForMenu({ button, ctrlKey }: PointerHit): boolean {
  return button === RIGHT_BUTTON || ctrlKey;
}

function opensOnPlainClick({ pointerType }: PointerHit, walking: boolean): boolean {
  return !walking || pointerType === "touch";
}

function isHovering({ pointerType, buttons }: PointerHit): boolean {
  return pointerType !== "touch" && buttons === 0;
}

function isClick(start: Press, { clientX, clientY }: PointerHit): boolean {
  return Math.hypot(clientX - start.clientX, clientY - start.clientY) <= LONGEST_CLICK;
}
