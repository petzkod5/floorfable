import { useRef } from "react";
import type { ReactNode } from "react";

import { CloseIcon } from "../../Icons.tsx";
import { MODE_IN_USE, useFocusHeir } from "../../use-focus-heir.ts";
import { keyForScreenReader, keyLabel } from "../dock/shortcuts.ts";
import { showViewButtons, useViewButtons } from "./view-buttons.ts";
import type { ViewMove } from "./view-moves.ts";

export function ViewPad({ moves }: { moves: ViewMove[] }): ReactNode {
  return useViewButtons() && moves.length > 0 && <Pad moves={moves} />;
}

function Pad({ moves }: { moves: ViewMove[] }): ReactNode {
  const box = useRef<HTMLDivElement>(null);
  useFocusHeir(box, MODE_IN_USE);
  return (
    <div ref={box} className="view-pad" role="group" aria-label="Turn the view">
      {moves.map(({ name, label, shortcut, otherShortcut, Icon, use }) => (
        <button
          key={name}
          type="button"
          className={name}
          aria-label={label}
          aria-keyshortcuts={[shortcut, otherShortcut ?? []]
            .flat()
            .map((one) => keyForScreenReader(one, false))
            .join(" ")}
          title={`${label} (${keyLabel(shortcut, false)})`}
          onClick={use}
        >
          <Icon />
        </button>
      ))}
      <button
        type="button"
        className="hide"
        aria-label="Hide these buttons"
        title="Hide these buttons"
        onClick={() => showViewButtons(false)}
      >
        <CloseIcon />
      </button>
    </div>
  );
}
