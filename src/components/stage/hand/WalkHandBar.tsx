import type { ReactNode, RefObject } from "react";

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
type Hint = { keys: string[]; does: string };

const NEXT_IN_USE = `.furniture-in-view button, ${MODE_IN_USE}`;
const PUT_DOWN: Hint = { keys: ["Click", "Enter"], does: "Put down" };
const WITH_SINGLE_KEYS: Hint[] = [
  PUT_DOWN,
  { keys: ["Wheel"], does: "Turn" },
  { keys: ["Q", "R"], does: "Turn a little" },
];
const WITHOUT_SINGLE_KEYS: Hint[] = [PUT_DOWN, { keys: ["Wheel", ",", "."], does: "Turn" }];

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
      <ul>
        {hints.map(({ keys, does }) => (
          <li key={does}>
            {keys.map((key) => (
              <kbd key={key}>{key}</kbd>
            ))}
            {does}
          </li>
        ))}
      </ul>
      {onChange && (
        <button type="button" title="Right click" onClick={onChange}>
          Change
        </button>
      )}
      <button type="button" title={onChange ? "Esc" : "Esc or right click"} onClick={onPutAway}>
        {onChange ? "Put away" : "Put back"}
      </button>
    </div>
  );
}
