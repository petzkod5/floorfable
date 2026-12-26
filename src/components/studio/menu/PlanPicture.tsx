import { useState } from "react";
import type { ReactNode } from "react";

import { EnlargeIcon } from "../../Icons.tsx";
import type { HomeFloor } from "../home.ts";
import { LargePlan } from "./LargePlan.tsx";
import { PlanOverlay } from "./PlanOverlay.tsx";

export function PlanPicture({ floor }: { floor: HomeFloor }): ReactNode {
  const [isMissing, setIsMissing] = useState(false);
  const [isLarge, setIsLarge] = useState(false);
  const noteMissing = (): void => setIsMissing(true);
  return (
    <>
      <button type="button" className="plan-picture" onClick={() => setIsLarge(true)}>
        <PlanOverlay floor={floor} onMissing={noteMissing} />
        <span>
          <EnlargeIcon /> Enlarge
        </span>
      </button>
      {isMissing && (
        <p role="alert" className="picture-missing">
          The plan picture can&apos;t be shown right now. Your home is safe, and you can go on working on it.
        </p>
      )}
      {isLarge && <LargePlan floor={floor} onMissing={noteMissing} onClose={() => setIsLarge(false)} />}
    </>
  );
}
