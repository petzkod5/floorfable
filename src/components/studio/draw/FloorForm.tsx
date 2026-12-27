import type { ReactNode } from "react";

import { MAX_FLOORS, MAX_FLOOR_NAME } from "../../../lib/fable.ts";
import type { Homes } from "../use-homes.ts";
import { AddFloor } from "./AddFloor.tsx";
import { NameInput } from "./NameInput.tsx";
import { RemoveFloor } from "./RemoveFloor.tsx";
import { StairsForm } from "./StairsForm.tsx";
import type { DrawingControl } from "./use-drawing.ts";

type FloorFormProps = { drawing: DrawingControl; homes: Homes };

export function FloorForm({ drawing, homes }: FloorFormProps): ReactNode {
  const { floor, home, perform } = drawing;
  const { levels } = home.house;
  const level = levels.find(({ storey }) => storey === floor);
  const isAtEnd = level === levels.at(0) || level === levels.at(-1);
  if (!level) {
    return null;
  }
  return (
    <details className="draw-floor">
      <summary>Floors and stairs</summary>
      <NameInput
        key={floor}
        label="Name of this floor"
        value={level.name}
        longest={MAX_FLOOR_NAME}
        onRename={(name) => {
          perform({ name: "rename-floor", input: { floor, name } }, `Named the floor ${name}`);
        }}
      />
      {levels.length < MAX_FLOORS && isAtEnd && <AddFloor drawing={drawing} homes={homes} />}
      <StairsForm drawing={drawing} />
      {levels.length > 1 && isAtEnd && <RemoveFloor key={`remove ${floor}`} drawing={drawing} name={level.name} />}
    </details>
  );
}
