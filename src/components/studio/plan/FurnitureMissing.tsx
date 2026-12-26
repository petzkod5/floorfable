import { useRef } from "react";
import type { ReactNode } from "react";

import { MODE_IN_USE, useFocusHeir } from "../../use-focus-heir.ts";
import type { Furnishing } from "../use-furnishing.ts";

export function FurnitureMissing({ furnishing: { onTryAgain } }: { furnishing: Furnishing }): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  useFocusHeir(button, MODE_IN_USE);
  return (
    <div className="furniture-missing" role="alert">
      <p>Furniture couldn&apos;t be loaded.</p>
      <button ref={button} type="button" className="quiet" onClick={onTryAgain}>
        Try again
      </button>
    </div>
  );
}
