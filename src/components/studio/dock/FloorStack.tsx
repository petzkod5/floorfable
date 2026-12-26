import { useState } from "react";
import type { CSSProperties, ReactNode } from "react";

import { ChevronIcon } from "../../Icons.tsx";
import type { FloorArrow, FloorStop, FloorTools } from "./floor-tools.ts";

type Slots = CSSProperties & Record<"--slots", number>;

export function FloorStack({ floors: { stops, up, down } }: { floors: FloorTools }): ReactNode {
  if (stops.length === 1) {
    return null;
  }
  const hasOutside = stops.some(({ floor }) => floor === null);
  const slots: Slots = { "--slots": hasOutside ? stops.length : stops.length + 1 };
  return (
    <div
      className={hasOutside ? "floor-stack" : "floor-stack floors-only"}
      role="group"
      aria-label="Floor"
      style={slots}
    >
      <ArrowButton arrow={up} direction="up" />
      {stops.map((stop) => (
        <div key={stop.id} className="floor-slot">
          <FloorBar stop={stop} />
        </div>
      ))}
      <ArrowButton arrow={down} direction="down" />
      <span className="sr-only" role="status">
        {stops.find(({ isShown }) => isShown)?.name}
      </span>
    </div>
  );
}

function FloorBar({ stop: { name, isShown, show } }: { stop: FloorStop }): ReactNode {
  const [isHeld, setIsHeld] = useState(false);
  const letGo = (): void => setIsHeld(false);
  return (
    <button
      type="button"
      className={isHeld ? "floor held" : "floor"}
      aria-current={isShown}
      onClick={show}
      onPointerDown={() => setIsHeld(true)}
      onPointerUp={letGo}
      onPointerCancel={letGo}
      onPointerLeave={letGo}
    >
      <span className="tip">{name}</span>
    </button>
  );
}

function ArrowButton({ arrow, direction }: { arrow: FloorArrow; direction: "up" | "down" }): ReactNode {
  const { label, shortcut, keyName, isAtEnd, use } = arrow;
  return (
    <button
      type="button"
      className={`floor-arrow ${direction}`}
      aria-label={label}
      aria-keyshortcuts={shortcut ?? undefined}
      aria-disabled={isAtEnd}
      onClick={use}
    >
      <ChevronIcon />
      <span className="tip" aria-hidden="true">
        {label}
        <kbd>{keyName}</kbd>
      </span>
    </button>
  );
}
