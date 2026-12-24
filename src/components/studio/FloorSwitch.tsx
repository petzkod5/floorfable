import type { ReactNode } from "react";

import type { Home } from "./home.ts";

type FloorSwitchProps = { home: Home; walking: boolean; onChange: (floor: number | null) => void };

export function FloorSwitch({ home, walking, onChange }: FloorSwitchProps): ReactNode {
  const { floors, shown } = home;
  if (walking && floors.length === 1) {
    return null;
  }
  const isSingle = floors.length === 1;
  return (
    <div className="floor-switch" role="group" aria-label="Floor">
      {!walking && (
        <button type="button" aria-pressed={shown === null} onClick={() => onChange(null)}>
          Outside
        </button>
      )}
      {floors
        .map(({ name, src }, index) => (
          <button key={src} type="button" aria-pressed={index === shown} onClick={() => onChange(index)}>
            {isSingle ? "Inside" : name}
          </button>
        ))
        .toReversed()}
    </div>
  );
}
