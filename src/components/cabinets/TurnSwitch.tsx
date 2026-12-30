import type { ReactNode } from "react";

import type { TileTurn } from "../../lib/plan/furniture/backsplashes.ts";
import { Switch } from "../Switch.tsx";

type TurnSwitchProps = { turns: readonly TileTurn[]; turned: TileTurn; onTurn: (turned: TileTurn) => void };

export function TurnSwitch({ turns, turned, onTurn }: TurnSwitchProps): ReactNode {
  const shown = turns.includes(turned) ? turned : 0;
  return (
    <Switch
      label="Tiles turned by"
      options={turns.map((turn) => ({ value: `${turn}`, label: `${turn}°` }))}
      value={`${shown}`}
      onChange={(next) => onTurn(turns.find((turn) => `${turn}` === next) ?? 0)}
    />
  );
}
