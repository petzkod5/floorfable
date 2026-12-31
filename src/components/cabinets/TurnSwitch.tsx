import type { ReactNode } from "react";

import type { TileTurn } from "../../lib/plan/furniture/backsplashes.ts";
import { Switch } from "../Switch.tsx";

type TurnSwitchProps = { turns: readonly TileTurn[]; turned: TileTurn; onTurn: (turned: TileTurn) => void };

export function TurnSwitch({ turns, turned, onTurn }: TurnSwitchProps): ReactNode {
  return (
    <Switch
      label="Tiles turned by"
      options={turns.map((turn) => ({ value: `${turn}`, label: `${turn}°` }))}
      value={`${turned}`}
      onChange={(next) => onTurn(turns.find((turn) => `${turn}` === next) ?? 0)}
    />
  );
}
