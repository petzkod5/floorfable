import { useMemo, useState } from "react";

import { surfaceId } from "../../lib/home/paint-surfaces.ts";
import type { House } from "../../lib/house/house.ts";
import type { PaintColor, PaintTarget } from "../../lib/plan/paint/coats.ts";
import { describeCoat } from "../../lib/plan/paint/describe-coat.ts";
import type { Editor, Paint } from "../stage/edit/editing.ts";
import type { HomeEdit } from "./home-history.ts";
import type { Homes } from "./use-homes.ts";
import { keepIfRoom } from "./walk/hotbar.ts";

type PaintEditor = { editor: Editor; takeBrush: () => void };

export function usePaintEditor({ home, mode, edit }: Homes, onDone: () => void): PaintEditor {
  const [isOn, setIsOn] = useState(false);
  const [paint, setPaint] = useState<Paint | null>(null);
  const { house } = home;

  const editor = useMemo<Editor>(
    () => ({
      isOn,
      paint,
      onPick: (picked, firstCoatOn) => {
        setIsOn(true);
        setPaint(picked);
        if (mode === "walk") {
          keepIfRoom({ kind: "paint", color: picked.color });
        }
        if (firstCoatOn) {
          edit(newCoat(house, firstCoatOn, picked.color));
        }
      },
      onPaint: (target) => {
        if (paint) {
          edit(newCoat(house, target, paint.color));
        }
      },
      onPutAway: () => {
        setIsOn(false);
        setPaint(null);
        onDone();
      },
    }),
    [house, mode, isOn, paint, edit, onDone],
  );

  function takeBrush(): void {
    setIsOn(true);
    setPaint(null);
  }

  return { editor, takeBrush };
}

function newCoat(house: House, target: PaintTarget, color: PaintColor): HomeEdit {
  const storey = target.at.storey ?? 0;
  const plan = house.levels.find((level) => level.storey === storey)?.plan ?? house.ground.plan;
  const words = describeCoat(target, color, plan);
  const input = { floor: storey, surfaces: [surfaceId(target.at)] };
  return color === null ? { name: "remove-paint", input, words } : { name: "paint", input: { ...input, color }, words };
}
