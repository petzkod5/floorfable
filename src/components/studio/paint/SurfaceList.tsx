import { useId, useRef } from "react";
import type { ReactNode } from "react";

import { paintName } from "../../../lib/paint-colors.ts";
import type { Plan } from "../../../lib/plan/model.ts";
import { colorAt } from "../../../lib/plan/paint/coats.ts";
import type { PaintColor } from "../../../lib/plan/paint/coats.ts";
import { announceCoat } from "../../../lib/plan/paint/describe-coat.ts";
import type { NamedSurface, PaintableRoom } from "../../../lib/plan/paint/paintable-rooms.ts";
import { ColorChip } from "../../stage/edit/ColorChip.tsx";
import { chooseSurface } from "../../stage/edit/editing.ts";
import { useFocusHeir } from "../../use-focus-heir.ts";
import type { PaintInUse } from "./coloring.ts";

type SurfaceListProps = { room: PaintableRoom; plan: Plan; inUse: PaintInUse };
type SurfaceButtonProps = {
  surface: NamedSurface;
  color: PaintColor;
  onMark: (surface: NamedSurface | null) => void;
  onPaint: () => void;
};

export function SurfaceList({ room, plan, inUse }: SurfaceListProps): ReactNode {
  const { coats, paint, onChoice, onPaint, say } = inUse;
  const list = useRef<HTMLUListElement>(null);
  useFocusHeir(list, ".surface-panel");
  return (
    <ul ref={list} className="surface-list" aria-label={room.name}>
      {room.surfaces.map((surface) => {
        const { name, target } = surface;
        const before = colorAt(coats, target.at);
        return (
          <li key={name}>
            <SurfaceButton
              surface={surface}
              color={before}
              onMark={(marked) => onChoice(chooseSurface(marked))}
              onPaint={() => {
                onPaint(target);
                say(announceCoat({ target, color: paint.color, before }, plan));
              }}
            />
          </li>
        );
      })}
    </ul>
  );
}

function SurfaceButton({ surface, color, onMark, onPaint }: SurfaceButtonProps): ReactNode {
  const id = useId();
  return (
    <>
      <button
        type="button"
        aria-describedby={id}
        onFocus={() => onMark(surface)}
        onBlur={() => onMark(null)}
        onKeyDown={(event) => {
          if (event.repeat && event.key === "Enter") {
            event.preventDefault();
          }
        }}
        onClick={onPaint}
      >
        <ColorChip color={color} />
        {surface.name}
      </button>
      <span id={id} hidden>
        {paintName(color)}
      </span>
    </>
  );
}
