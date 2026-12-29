import type { ReactNode, RefObject } from "react";

import { KeyHints } from "../../KeyHints.tsx";
import type { KeyHint } from "../../KeyHints.tsx";
import { useSingleKeys } from "../../single-keys.ts";
import { MODE_IN_USE, useFocusHeir } from "../../use-focus-heir.ts";

type WalkHandBarProps = {
  box: RefObject<HTMLDivElement | null>;
  name: string;
  whyNot: string | null;
  isHidden: boolean;
  canTurn: boolean;
  onChange: (() => void) | null;
  onPutAway: () => void;
};

const NEXT_IN_USE = `.furniture-in-view button, ${MODE_IN_USE}`;
const PUT_DOWN: KeyHint = { keys: ["Click", "Enter"], does: "Put down" };
const WITH_SINGLE_KEYS: KeyHint[] = [
  PUT_DOWN,
  { keys: ["Wheel"], does: "Turn" },
  { keys: ["Q", "R"], does: "Turn a little" },
];
const WITHOUT_SINGLE_KEYS: KeyHint[] = [PUT_DOWN, { keys: ["Wheel", ",", "."], does: "Turn" }];

export function WalkHandBar(props: WalkHandBarProps): ReactNode {
  const { box, name, whyNot, isHidden, canTurn, onChange, onPutAway } = props;
  useFocusHeir(box, NEXT_IN_USE);
  const hintsToTurn = useSingleKeys() ? WITH_SINGLE_KEYS : WITHOUT_SINGLE_KEYS;
  const hints = canTurn ? hintsToTurn : [PUT_DOWN];
  return (
    <div
      ref={box}
      className="furniture-in-hand"
      role="group"
      aria-label="Furniture in hand"
      tabIndex={-1}
      hidden={isHidden}
    >
      <p className={whyNot === null ? "hand-name" : "hand-name refused"}>
        <strong>{name}</strong>
        <span>{whyNot ?? "Fits here"}</span>
      </p>
      <KeyHints hints={hints} />
      {onChange && (
        <button type="button" onClick={onChange}>
          <kbd>Right click</kbd>
          Change
        </button>
      )}
      <button type="button" onClick={onPutAway}>
        <kbd>Esc</kbd>
        {onChange ? "Put away" : "Put back"}
      </button>
    </div>
  );
}
