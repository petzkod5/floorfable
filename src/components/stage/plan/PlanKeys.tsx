import type { ReactNode, Ref } from "react";

import type { Units } from "../../../lib/plan/units.ts";
import { describeKeys, describePlan } from "./describe-plan.ts";

type PlanKeysProps = {
  name: string;
  rooms: number;
  pieces: number;
  units: Units;
  viewBox: string;
  person: Ref<HTMLDivElement>;
  sight: Ref<SVGPolygonElement>;
  children: ReactNode;
};

export function PlanKeys(props: PlanKeysProps): ReactNode {
  const { name, rooms, pieces, units, viewBox, person, sight, children } = props;
  return (
    <div className="plan-keys" role="application" aria-label={`Plan of ${name}`} aria-describedby="plan-about">
      <svg className="plan-drawing" viewBox={viewBox} role="presentation">
        {children}
      </svg>
      <svg className="plan-sight" viewBox={viewBox} aria-hidden="true">
        <polygon ref={sight} />
      </svg>
      <div
        ref={person}
        className="person"
        role="img"
        tabIndex={-1}
        aria-label="You"
        aria-describedby="room-here plan-walking"
        data-away=""
      >
        <span className="person-arm" />
        <span className="person-handle" data-grab="turn" />
        <span className="person-body" data-grab="person" />
      </div>
      <p id="plan-about" hidden>
        {describePlan(rooms, pieces, units)}
      </p>
      <p id="plan-walking" hidden>
        {describeKeys(pieces > 0)}
      </p>
    </div>
  );
}
