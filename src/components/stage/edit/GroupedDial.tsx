import type { ReactNode } from "react";

import { wedgeOutline } from "../../../lib/action-wheel.ts";
import type { Push } from "../../../lib/action-wheel.ts";
import { FAN_SLICES } from "../../../lib/grouped-wheel.ts";
import type { DrawnItem, DrawnWheel } from "./drawn-wheel.ts";
import { countParts } from "./wheel-items.ts";

const RING = { inner: 70, outer: 142 };
const ITEMS = { inner: RING.inner + 4, outer: RING.outer - 4 };
const FAN = { inner: 156, outer: 220 };
const REACH = 236;
const SEEN_FROM = 6;

export function GroupedDial({ wheel: { items, fan }, push }: { wheel: DrawnWheel; push: Push }): ReactNode {
  return (
    <svg viewBox={`${-REACH} ${-REACH} ${2 * REACH} ${2 * REACH}`} aria-hidden="true">
      <circle className="wheel-track" r={(RING.inner + RING.outer) / 2} strokeWidth={RING.outer - RING.inner} />
      {items.map((drawn) => (
        <ItemWedge key={drawn.slice} drawn={drawn} count={items.length} />
      ))}
      {fan.map(({ look, slice }) => (
        <path key={slice} className={`wheel-wedge fan ${look}`} d={wedgeOutline(slice, FAN_SLICES, FAN)} />
      ))}
      <circle className="wheel-center" r={RING.inner - 8} />
      {Math.hypot(push.x, push.y) > SEEN_FROM && (
        <path
          className="wheel-needle"
          d="M -7 -61 L 0 -69 L 7 -61 Z"
          transform={`rotate(${(Math.atan2(push.x, -push.y) * 180) / Math.PI})`}
        />
      )}
    </svg>
  );
}

function ItemWedge({ drawn: { item, look, slice }, count }: { drawn: DrawnItem; count: number }): ReactNode {
  return (
    <>
      <path className={`wheel-wedge ${look}`} d={wedgeOutline(slice, count, ITEMS)} />
      {countParts(item) > 0 && (
        <path
          className={`wheel-more ${look}`}
          d="M -7 -147 L 0 -152 L 7 -147"
          transform={`rotate(${(slice / count) * 360})`}
        />
      )}
    </>
  );
}
