import { useRef } from "react";
import type { ReactNode } from "react";

import { CloseIcon } from "../../Icons.tsx";
import { MODE_IN_USE, useFocusHeir } from "../../use-focus-heir.ts";
import { ProgressNote } from "../menu/ProgressNote.tsx";
import { useDesigner } from "./designer-context.ts";
import { describePreview } from "./preview.ts";
import type { Preview } from "./preview.ts";
import { PreviewChoice } from "./PreviewChoice.tsx";

export function DesignNote(): ReactNode {
  const { progress, done, panel } = useDesigner();
  return (
    <>
      <p className="sr-only" role="status">
        {progress ? `${progress.task}. ${progress.news ?? ""}` : done}
      </p>
      {panel.name !== "design" && <CurrentNote />}
    </>
  );
}

function CurrentNote(): ReactNode {
  const { progress, problem, preview, panel, clearProblem, cancel } = useDesigner();
  if (progress) {
    return <ProgressNote progress={progress} reminders={0} onCancel={cancel} />;
  }
  if (preview) {
    return <PreviewNote preview={preview} onSeeReasons={() => panel.open("design")} />;
  }
  return (
    problem !== null && (
      <div className="note problem">
        <p role="alert">{problem}</p>
        <button type="button" className="quiet dismiss" aria-label="Dismiss this message" onClick={clearProblem}>
          <CloseIcon />
        </button>
      </div>
    )
  );
}

function PreviewNote({ preview, onSeeReasons }: { preview: Preview; onSeeReasons: () => void }): ReactNode {
  const note = useRef<HTMLDivElement>(null);
  useFocusHeir(note, MODE_IN_USE);
  return (
    <div ref={note} className="note choices">
      <p>
        This is a preview
        <small>{describePreview(preview)}. Nothing is saved yet.</small>
      </p>
      <PreviewChoice />
      <button type="button" className="quiet" onClick={onSeeReasons}>
        See reasons
      </button>
    </div>
  );
}
