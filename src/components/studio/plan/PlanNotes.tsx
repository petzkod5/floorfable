import { useRef } from "react";
import type { ReactNode } from "react";

import { UndoIcon } from "../../Icons.tsx";
import type { Arranging } from "../../stage/plan/arranging.ts";
import { MODE_IN_USE, useFocusHeir } from "../../use-focus-heir.ts";
import { shownFloor } from "../home.ts";
import type { Home } from "../home.ts";

type PlanNotesProps = { home: Home; arranging: Arranging | null };

export function PlanNotes({ home, arranging }: PlanNotesProps): ReactNode {
  const isArranged = shownFloor(home).arrangement !== null;
  return (
    <>
      <p className="plan-note">Furniture changes need a computer</p>
      {arranging && isArranged && <PutBack arranging={arranging} />}
    </>
  );
}

function PutBack({ arranging }: { arranging: Arranging }): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  useFocusHeir(button, MODE_IN_USE);

  function putAllBack(): void {
    arranging.onArrange({ kind: "put-back" });
  }

  return (
    <button ref={button} type="button" className="put-back" onClick={putAllBack}>
      <UndoIcon />
      Reset furniture on this floor
    </button>
  );
}
