import type { ReactNode } from "react";

import type { Units } from "../../lib/plan/units.ts";
import type { Editor } from "../stage/edit/editing.ts";
import type { ViewMode } from "../stage/view-mode.ts";
import { Switch } from "../Switch.tsx";
import { EditHint } from "./EditHint.tsx";

type StageBarProps = {
  mode: ViewMode;
  units: Units;
  editor: Editor | null;
  isOutside: boolean;
  onChange: (mode: ViewMode) => void;
};

export function StageBar({ mode, units, editor, isOutside, onChange }: StageBarProps): ReactNode {
  return (
    <div className="stage-bar">
      <Switch
        label="View"
        options={[
          { value: "model", label: "Look from above" },
          { value: "walk", label: "Walk through" },
        ]}
        value={mode}
        onChange={onChange}
      />
      <p className="hint">
        {editor ? (
          <EditHint mode={mode} isPainting={editor.paint !== null} isOutside={isOutside} />
        ) : (
          <ViewHint mode={mode} units={units} />
        )}
      </p>
    </div>
  );
}

function ViewHint({ mode, units }: { mode: ViewMode; units: Units }): ReactNode {
  if (mode === "model") {
    return `Drag to turn, scroll to zoom. Each square is ${units === "ft" ? "3 ft" : "1 m"}.`;
  }
  return (
    <>
      <span className="with-keys">
        Click to look with the mouse, or drag. Move with W A S D or the arrow keys, and hold Shift to run.{" "}
      </span>
      <span className="with-touch">Drag to look around. Walk with the arrows. </span>
      <span className="skip">Either skips the flight in. </span>
      <span className="with-keys">Esc frees the mouse, then leaves.</span>
    </>
  );
}
