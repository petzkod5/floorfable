import { useEffect, useState } from "react";
import type { ReactNode } from "react";

import { MAX_FABLES, NO_ROOM } from "../../../lib/fable.ts";
import type { Autosave } from "../saving/autosave.ts";
import { useSaveState } from "../saving/use-save-state.ts";
import { asCopy, asCopyAgain } from "../saving/work.ts";
import type { Work } from "../saving/work.ts";

type SaveNoteProps = {
  autosave: Autosave<Work>;
  titles: string[];
  onLoadNewer: (fableId: string) => void;
  onSeeFables: (() => void) | null;
};

const COPY_NOTE_MS = 8000;

export function SaveNote({ autosave, titles, onLoadNewer, onSeeFables }: SaveNoteProps): ReactNode {
  const { status, fableId, why, isNewCopy } = useSaveState(autosave, (state) => state);
  if (status === "outdated") {
    return <OutdatedNote autosave={autosave} titles={titles} onLoadNewer={onLoadNewer} onSeeFables={onSeeFables} />;
  }
  if (status === "copy-refused") {
    return <CopyRefusedNote autosave={autosave} titles={titles} onSeeFables={onSeeFables} />;
  }
  if (status === "gone") {
    return (
      <div className="note problem choices">
        <p role="alert">
          This Fable was deleted in another tab or on another device.
          <small>What you see here isn&apos;t saved any more.</small>
        </p>
        <button type="button" className="quiet" onClick={() => autosave.startAgain()}>
          Save it as a new Fable
        </button>
      </div>
    );
  }
  if (status === "full") {
    return (
      <div className="note problem choices">
        <p role="alert">This home isn&apos;t saved. Delete one of your {MAX_FABLES} Fables, and it will be.</p>
        <SeeFables onClick={onSeeFables} />
      </div>
    );
  }
  if (status === "refused") {
    return (
      <div className="note problem">
        <p role="alert">
          This home can&apos;t be saved as it is.
          <small>{why}</small>
        </p>
      </div>
    );
  }
  return isNewCopy ? <CopyNote key={fableId} /> : null;
}

function OutdatedNote({ autosave, titles, onLoadNewer, onSeeFables }: SaveNoteProps): ReactNode {
  const { fableId, why, copyStop } = useSaveState(autosave, (state) => state);
  return (
    <div className="note problem choices">
      <p role="alert">
        This Fable was changed elsewhere.
        <small>Loading that version discards what you changed here.</small>
        {copyStop && <small>The duplicate couldn&apos;t be made. {copyStop === "full" ? NO_ROOM : why}</small>}
      </p>
      {fableId !== null && (
        <button type="button" className="quiet" onClick={() => onLoadNewer(fableId)}>
          Discard mine and load
        </button>
      )}
      <button
        type="button"
        className="quiet"
        onClick={() => {
          void autosave.copy(asCopy(titles));
        }}
      >
        Keep mine as a duplicate
      </button>
      {copyStop === "full" && <SeeFables onClick={onSeeFables} />}
    </div>
  );
}

function CopyRefusedNote({ autosave, titles, onSeeFables }: Omit<SaveNoteProps, "onLoadNewer">): ReactNode {
  const { why, copyStop } = useSaveState(autosave, (state) => state);
  return (
    <div className="note problem choices">
      <p role="alert">
        The duplicate couldn&apos;t be made. {copyStop === "full" ? NO_ROOM : why}
        <small>You&apos;re still in the original. Changes since then wait until you choose where they go.</small>
      </p>
      <button type="button" className="quiet" onClick={() => autosave.keepOriginal()}>
        Go on in the original
      </button>
      <button
        type="button"
        className="quiet"
        onClick={() => {
          void autosave.copy(asCopyAgain(titles));
        }}
      >
        Try the duplicate again
      </button>
      {copyStop === "full" && <SeeFables onClick={onSeeFables} />}
    </div>
  );
}

function SeeFables({ onClick }: { onClick: (() => void) | null }): ReactNode {
  return (
    onClick && (
      <button type="button" className="quiet" onClick={onClick}>
        Your Fables
      </button>
    )
  );
}

function CopyNote(): ReactNode {
  const [isOver, setIsOver] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => setIsOver(true), COPY_NOTE_MS);
    return () => clearTimeout(timer);
  }, []);
  return isOver ? null : (
    <div className="note">
      <p role="status">
        You&apos;re in the duplicate now.
        <small>The other one is in Your Fables, and stays as it is.</small>
      </p>
    </div>
  );
}
