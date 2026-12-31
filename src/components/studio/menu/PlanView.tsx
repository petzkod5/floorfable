import type { ReactNode } from "react";

import { isDrawnHere, keyOf } from "../../../lib/picture.ts";
import type { Picture } from "../../../lib/picture.ts";
import { shownFloor } from "../home.ts";
import type { Home } from "../home.ts";
import { describeFound } from "./describe-found.ts";
import { PlanKey } from "./PlanKey.tsx";
import { PlanPicture } from "./PlanPicture.tsx";
import { warningsOf } from "./warnings-of.ts";
import { Warnings } from "./Warnings.tsx";

type PlanViewProps = { home: Home; busy: boolean; onReadAgain: (picture: Picture) => void };

export function PlanView({ home, busy, onReadAgain }: PlanViewProps): ReactNode {
  const floor = shownFloor(home);
  const { picture, raw } = floor;
  return (
    <>
      <PlanPicture key={keyOf(picture)} floor={floor} />
      <PlanKey />
      <p>{describeFound(raw, isDrawnHere(picture) ? "Drawn here, with" : "Found")}</p>
      {!busy && !isDrawnHere(picture) && (
        <p className="again">
          Something wrong?{" "}
          <button type="button" className="link" onClick={() => onReadAgain(picture)}>
            Read this plan again
          </button>
          .{" "}
          {raw.fixed?.isRedrawn === true && "That replaces the rooms you changed, with their walls, doors and stairs. "}
          You can undo it.
        </p>
      )}
      <Warnings warnings={warningsOf(home)} />
    </>
  );
}
