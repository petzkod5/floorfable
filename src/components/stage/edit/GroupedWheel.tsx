import { useRef } from "react";
import type { ReactNode } from "react";

import type { Action } from "./actions.ts";
import { drawWheel, itemAt } from "./drawn-wheel.ts";
import type { DrawnItem } from "./drawn-wheel.ts";
import { GroupedDial } from "./GroupedDial.tsx";
import { useWheelSteering } from "./use-wheel-steering.ts";
import { countParts, isGroup } from "./wheel-items.ts";
import type { WheelItem } from "./wheel-items.ts";

type GroupedWheelProps = {
  items: WheelItem[];
  staysOpen: boolean;
  isOff: (action: Action) => boolean;
  onChoose: (action: Action | null) => void;
};

export function GroupedWheel({ items, staysOpen: isKept, isOff, onChoose }: GroupedWheelProps): ReactNode {
  const wheel = useRef<HTMLDivElement>(null);
  const isItemOff = (item: WheelItem): boolean => (isGroup(item) ? item.isOff === true : isOff(item));
  const { push, spot, staysOpen } = useWheelSteering(
    { wheel, parts: items.map((item) => countParts(item)), isKept },
    (chosen) => {
      const item = itemAt(items, chosen);
      onChoose(item && !isGroup(item) && !isOff(item) ? item : null);
    },
  );
  const drawn = drawWheel(items, spot, isItemOff);
  const { aimedAt } = drawn;
  const isAimedOff = aimedAt !== null && isItemOff(aimedAt);
  return (
    <div className="wheel-layer">
      <div ref={wheel} className="action-wheel" role="group" aria-label="Actions">
        <GroupedDial wheel={drawn} push={push} />
        {[...drawn.items, ...drawn.fan].map((one) => (
          <WheelLabel key={`${one.item.label} ${one.slice}`} drawn={one} />
        ))}
        <p className="wheel-hub">
          <HubWords item={aimedAt} isOff={isAimedOff} />
        </p>
      </div>
      <p className="wheel-key" role="status">
        {!staysOpen && <kbd>E</kbd>}
        {sayNext(isAimedOff ? null : aimedAt, staysOpen)}
      </p>
    </div>
  );
}

function WheelLabel({ drawn: { item, look, at } }: { drawn: DrawnItem }): ReactNode {
  return (
    <span className={`wheel-action ${look}`} style={{ translate: `calc(${at.x}px - 50%) calc(${at.y}px - 50%)` }}>
      <item.Icon />
      <span>{item.label}</span>
    </span>
  );
}

function HubWords({ item, isOff }: { item: WheelItem | null; isOff: boolean }): ReactNode {
  if (item === null) {
    return <span>Choose an action</span>;
  }
  const whyOff = "whyOff" in item ? item.whyOff : undefined;
  return (
    <span>
      <strong>{item.label}</strong>
      {isOff ? (whyOff ?? "Not now") : item.detail}
    </span>
  );
}

function sayNext(item: WheelItem | null, staysOpen: boolean): string {
  const act = staysOpen ? "Press" : "Let go";
  if (item === null) {
    return staysOpen ? "Press the middle to cancel" : "Let go to cancel";
  }
  return isGroup(item) ? "Push further to choose" : `${act} to ${item.outcome}`;
}
