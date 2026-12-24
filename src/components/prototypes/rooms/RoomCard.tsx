import type { ReactNode } from "react";

import { PAINT_COLORS, paintName } from "../../../lib/paint-colors.ts";
import type { Room } from "../../../lib/plan/model.ts";
import type { PaintColor } from "../../../lib/plan/paint/coats.ts";
import { formatArea } from "../../../lib/plan/units.ts";
import type { Paint } from "../../stage/edit/editing.ts";
import { describeSize } from "../shared/describe-home.ts";
import { Glyph } from "../shared/Glyph.tsx";
import type { Prototype } from "../shared/use-prototype.ts";
import { HomeCard } from "./HomeCard.tsx";

import styles from "./rooms.module.css";

type RoomCardProps = {
  room: Room | null;
  prototype: Prototype;
  color: PaintColor;
  onTry: (paint: Paint | null) => void;
  onPaint: (color: PaintColor) => void;
};

const SWATCHES: PaintColor[] = [null, ...PAINT_COLORS.map(({ color }) => color)];

export function RoomCard({ room, prototype, color, onTry, onPaint }: RoomCardProps): ReactNode {
  const { units, walkInto } = prototype;
  if (!room) {
    return <HomeCard prototype={prototype} />;
  }
  return (
    <section className={styles["card"]}>
      <h2>{room.name}</h2>
      <p>
        {formatArea(room.area, units)}, {describeSize(room, units)}
      </p>
      <button type="button" className={styles["enter"]} onClick={() => walkInto(room)}>
        <Glyph name="walk" /> Stand here
      </button>
      <p className={styles["walls"]}>
        Walls <span>{color === null ? "Bare plaster" : paintName(color)}</span>
      </p>
      <div className={styles["swatches"]} onPointerLeave={() => onTry(null)}>
        {SWATCHES.map((swatch) => (
          <button
            key={swatch}
            type="button"
            aria-label={swatch === null ? "Bare plaster" : paintName(swatch)}
            aria-pressed={swatch === color}
            style={{ backgroundColor: swatch ?? "#fbfbf8" }}
            onPointerEnter={() => onTry({ color: swatch })}
            onFocus={() => onTry({ color: swatch })}
            onBlur={() => onTry(null)}
            onClick={() => onPaint(swatch)}
          />
        ))}
      </div>
    </section>
  );
}
