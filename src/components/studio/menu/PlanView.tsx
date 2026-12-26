import type { ReactNode } from "react";

import { addressOf } from "../../../lib/picture.ts";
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
      <PlanPicture key={addressOf(picture)} floor={floor} />
      <PlanKey />
      <p>{describeFound(raw)}</p>
      {!busy && (
        <p className="again">
          Something wrong?{" "}
          <button type="button" className="link" onClick={() => onReadAgain(picture)}>
            Read this plan again
          </button>
          . You can undo it.
        </p>
      )}
      <Warnings warnings={warningsOf(home)} />
    </>
  );
}
