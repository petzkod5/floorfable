import type { ReactNode } from "react";

import type { Countertop, CountertopEdge } from "../../lib/plan/furniture/cabinets.ts";
import { COUNTERTOPS, isMadeOf } from "../../lib/plan/furniture/countertops.ts";
import { Switch } from "../Switch.tsx";

type CountertopChoiceProps = {
  chosen: Countertop | null | undefined;
  isNeeded?: boolean;
  onChoose: (countertop: Countertop | null) => void;
};

const EDGES: { value: CountertopEdge; label: string }[] = [
  { value: "square", label: "Square" },
  { value: "rounded", label: "Rounded" },
  { value: "chamfered", label: "Chamfered" },
];

export function CountertopChoice({ chosen, isNeeded = false, onChoose }: CountertopChoiceProps): ReactNode {
  return (
    <>
      <div className="cabinet-row">
        <span aria-hidden="true">Countertop</span>
        {chosen === undefined && <span>Like the cabinet beside it</span>}
      </div>
      <div className="paint-colors cabinet-colors countertop-colors" role="group" aria-label="Countertop">
        {!isNeeded && (
          <button
            type="button"
            className="paint-color bare"
            title="No countertop"
            aria-label="No countertop"
            aria-pressed={chosen === null}
            onClick={() => onChoose(null)}
          />
        )}
        {COUNTERTOPS.map(({ name, material, color }) => (
          <button
            key={name}
            type="button"
            className="paint-color"
            style={{ backgroundColor: color }}
            title={name}
            aria-label={name}
            aria-pressed={isMadeOf(chosen ?? null, { material, color })}
            onClick={() => onChoose({ material, color, edge: chosen?.edge ?? "square" })}
          />
        ))}
      </div>
      {chosen && (
        <div className="cabinet-row">
          <span aria-hidden="true">Edges</span>
          <Switch
            label="Edges of the countertop"
            options={EDGES}
            value={chosen.edge}
            onChange={(edge) => onChoose({ ...chosen, edge })}
          />
        </div>
      )}
    </>
  );
}
