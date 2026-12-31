import { useRef } from "react";
import type { ReactNode } from "react";

import { paintName } from "../../../lib/paint-colors.ts";
import { ChevronIcon, RoomsIcon } from "../../Icons.tsx";
import { KeyHints } from "../../KeyHints.tsx";
import { useSingleKeys } from "../../single-keys.ts";
import { MODE_IN_USE, useFocusHeir } from "../../use-focus-heir.ts";
import { ColorChip } from "./ColorChip.tsx";
import type { Editor, Paint } from "./editing.ts";
import { useMouseHeld } from "./use-mouse-held.ts";

type PaintInHandProps = {
  paint: Paint;
  editor: Editor;
  isHidden: boolean;
  walking: boolean;
  onChange: () => void;
  onList: () => void;
};

const HINTS = [
  { keys: ["Click"], does: "Paint it" },
  { keys: ["E"], does: "Another color" },
];

export function PaintInHand({
  paint: { color },
  editor: { onPutAway },
  isHidden,
  walking,
  onChange,
  onList,
}: PaintInHandProps): ReactNode {
  const box = useRef<HTMLDivElement>(null);
  useFocusHeir(box, MODE_IN_USE);
  const isColorOnWheel = useSingleKeys() && walking;
  const isMouseHeld = useMouseHeld();
  const name = color === null ? "Remove paint" : paintName(color);
  return (
    <div ref={box} className="paint-in-hand" role="group" aria-label="Paint in hand" hidden={isHidden}>
      {isColorOnWheel ? (
        <>
          <p>
            <ColorChip color={color} />
            {name}
          </p>
          <KeyHints hints={HINTS} />
        </>
      ) : (
        <button type="button" title="Change color" onClick={onChange}>
          <ColorChip color={color} />
          {name}
          <ChevronIcon />
        </button>
      )}
      <button
        type="button"
        className="opens-list"
        aria-label="Pick what to paint from a list"
        title="Pick from a list"
        onClick={onList}
      >
        <RoomsIcon />
      </button>
      <button type="button" onClick={onPutAway}>
        {walking && !isMouseHeld && <kbd>Esc</kbd>}
        Done
      </button>
    </div>
  );
}
