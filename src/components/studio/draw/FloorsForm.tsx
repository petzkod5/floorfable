import type { ReactNode } from "react";

import { MAX_FLOOR_NAME, MAX_FLOORS } from "../../../lib/fable.ts";
import { AddFloor } from "./AddFloor.tsx";
import { NameInput } from "./NameInput.tsx";
import { RemoveFloor } from "./RemoveFloor.tsx";
import type { DrawingControl } from "./use-drawing.ts";

export function FloorsForm({ drawing }: { drawing: DrawingControl }): ReactNode {
  const { floor, home, perform } = drawing;
  const { levels } = home.house;
  const level = levels.find(({ storey }) => storey === floor);
  return (
    level && (
      <>
        <NameInput
          key={floor}
          label="Name of this floor"
          value={level.name}
          longest={MAX_FLOOR_NAME}
          onRename={(name) => {
            perform({ name: "rename-floor", input: { floor, name } }, `Named the floor ${name}`);
          }}
        />
        {levels.length < MAX_FLOORS && <AddFloor drawing={drawing} />}
        {levels.length > 1 && <RemoveFloor key={`remove ${floor}`} drawing={drawing} name={level.name} />}
      </>
    )
  );
}
