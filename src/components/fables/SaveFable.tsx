import type { ReactNode } from "react";

import { MAX_FABLES } from "../../lib/fable.ts";
import { FableMessage } from "./FableMessage.tsx";
import type { SavedFables } from "./use-saved-fables.ts";

type SaveFableProps = {
  title: string;
  isSaved: boolean;
  saved: Pick<SavedFables, "fables" | "message" | "isWorking" | "save">;
  busy: boolean;
};

export function SaveFable({ title, isSaved, saved, busy }: SaveFableProps): ReactNode {
  const { fables, message, isWorking, save } = saved;
  const isDisabled = busy || isWorking || title.trim() === "";
  const isFull = fables.length >= MAX_FABLES;
  const canAdd = !isDisabled && !isFull;
  return (
    <div className="save">
      {isSaved ? (
        <div className="actions">
          <button type="button" className="primary" disabled={isDisabled} onClick={() => save(false)}>
            Save changes
          </button>
          <button type="button" className="secondary" disabled={!canAdd} onClick={() => save(true)}>
            Save a copy
          </button>
        </div>
      ) : (
        <div className="actions">
          <button type="button" className="primary" disabled={!canAdd} onClick={() => save(false)}>
            Save as a Fable
          </button>
        </div>
      )}
      {isFull && (
        <p role="status">
          You&apos;ve used all {MAX_FABLES} Fables. Delete one first to save {isSaved ? "a copy" : "this one"}.
        </p>
      )}
      {message?.about === "saving" && <FableMessage text={message.text} isProblem={message.isProblem} />}
    </div>
  );
}
