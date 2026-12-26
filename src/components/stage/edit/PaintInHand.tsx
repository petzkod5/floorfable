import { useRef } from "react";
import type { ReactNode } from "react";

import { paintName } from "../../../lib/paint-colors.ts";
import { ChevronIcon, RoomsIcon } from "../../Icons.tsx";
import { MODE_IN_USE, useFocusHeir } from "../../use-focus-heir.ts";
import { ColorChip } from "./ColorChip.tsx";
import type { Editor, Paint } from "./editing.ts";

type PaintInHandProps = {
  paint: Paint;
  editor: Editor;
  isHidden: boolean;
  onChange: (() => void) | null;
  onList: () => void;
};

export function PaintInHand({
  paint: { color },
  editor: { onPutAway },
  isHidden,
  onChange,
  onList,
}: PaintInHandProps): ReactNode {
  const box = useRef<HTMLDivElement>(null);
  useFocusHeir(box, MODE_IN_USE);
  const name = color === null ? "Remove paint" : paintName(color);
  return (
    <div ref={box} className="paint-in-hand" role="group" aria-label="Paint in hand" hidden={isHidden}>
      {onChange ? (
        <button type="button" title="Change color" onClick={onChange}>
          <ColorChip color={color} />
          {name}
          <ChevronIcon />
        </button>
      ) : (
        <p>
          <ColorChip color={color} />
          {name}
        </p>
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
        Done
      </button>
    </div>
  );
}
