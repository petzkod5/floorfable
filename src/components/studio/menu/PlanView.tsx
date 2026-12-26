import type { ReactNode } from "react";

import { addressOf } from "../../../lib/picture.ts";
import type { Picture } from "../../../lib/picture.ts";
import { shownFloor } from "../home.ts";
import type { Home } from "../home.ts";
import { PlanOverlay } from "./PlanOverlay.tsx";
import { warningsOf } from "./warnings-of.ts";
import { Warnings } from "./Warnings.tsx";

type PlanViewProps = { home: Home; busy: boolean; onReadAgain: (picture: Picture) => void };

export function PlanView({ home, busy, onReadAgain }: PlanViewProps): ReactNode {
  const { name, picture, width, height, raw } = shownFloor(home);
  const src = addressOf(picture);
  return (
    <>
      <PlanOverlay key={src} title={name} src={src} width={width} height={height} raw={raw} />
      <p className="key">
        <span className="wall">Wall</span> <span className="door">Door or passage</span>{" "}
        <span className="window">Window</span> <span className="stair">Stairs</span>
      </p>
      {!busy && (
        <p className="again">
          Something wrong?{" "}
          <button type="button" className="link" onClick={() => onReadAgain(picture)}>
            Read this plan again
          </button>{" "}
          with a more careful model.
        </p>
      )}
      <Warnings warnings={warningsOf(home)} />
    </>
  );
}
