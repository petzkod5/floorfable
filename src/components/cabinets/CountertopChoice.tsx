import type { ReactNode } from "react";

import type { Countertop } from "../../lib/plan/furniture/cabinets.ts";
import { COUNTERTOPS, isSameCountertop } from "../../lib/plan/furniture/countertops.ts";

type CountertopChoiceProps = { chosen: Countertop | null; onChoose: (countertop: Countertop | null) => void };

export function CountertopChoice({ chosen, onChoose }: CountertopChoiceProps): ReactNode {
  return (
    <>
      <div className="cabinet-row">
        <span aria-hidden="true">Countertop</span>
      </div>
      <div className="paint-colors cabinet-colors countertop-colors" role="group" aria-label="Countertop">
        <button
          type="button"
          className="paint-color bare"
          title="No countertop"
          aria-label="No countertop"
          aria-pressed={chosen === null}
          onClick={() => onChoose(null)}
        />
        {COUNTERTOPS.map(({ name, material, color }) => (
          <button
            key={name}
            type="button"
            className="paint-color"
            style={{ backgroundColor: color }}
            title={name}
            aria-label={name}
            aria-pressed={isSameCountertop(chosen, { material, color })}
            onClick={() => onChoose({ material, color })}
          />
        ))}
      </div>
    </>
  );
}
