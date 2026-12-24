import type { ReactNode } from "react";

import { PAINT_COLORS, paintName } from "../../../lib/paint-colors.ts";
import type { PaintColor } from "../../../lib/plan/paint/coats.ts";
import type { Paint } from "./editing.ts";
import { PaintMixer } from "./PaintMixer.tsx";

type PaintPickerProps = {
  title: string;
  inHand: Paint | null;
  trying: Paint | null;
  onTry: (paint: Paint | null) => void;
  onPick: (paint: Paint) => void;
};

const SWATCHES: PaintColor[] = [...PAINT_COLORS.map(({ color }) => color), null];

export function PaintPicker({ title, inHand, trying, onTry, onPick }: PaintPickerProps): ReactNode {
  return (
    <div className="paint-picker">
      <header>
        <h2>{title}</h2>
        <p>{trying ? paintName(trying.color) : "Choose a color"}</p>
      </header>
      <div className="paint-colors">
        {SWATCHES.map((color) => (
          <button
            key={color}
            type="button"
            className={color === null ? "paint-color bare" : "paint-color"}
            style={{ backgroundColor: color ?? "" }}
            aria-label={color === null ? "Remove paint" : paintName(color)}
            aria-pressed={inHand?.color === color}
            onPointerEnter={() => onTry({ color })}
            onPointerLeave={() => onTry(null)}
            onFocus={() => onTry({ color })}
            onBlur={() => onTry(null)}
            onClick={() => onPick({ color })}
          />
        ))}
      </div>
      <PaintMixer
        color={inHand?.color ?? null}
        onTry={(color) => onTry({ color })}
        onMix={(color) => onPick({ color })}
      />
    </div>
  );
}
