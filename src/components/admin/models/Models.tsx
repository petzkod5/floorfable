import { useState } from "react";
import type { ReactNode } from "react";

import type { ModelReviewsReply } from "../../../lib/model-reviews.ts";
import { ChangeLine } from "../ChangeLine.tsx";
import type { PageProps } from "../sections.ts";
import { TryAgain } from "../TryAgain.tsx";
import { FailedModels } from "./FailedModels.tsx";
import { ReviewBoard } from "./ReviewBoard.tsx";
import { useModelChoices } from "./use-model-choices.ts";
import type { ModelChoices } from "./use-model-choices.ts";

import "./models.css";

type Shown = "waiting" | "failed";

export function Models({ change }: Pick<PageProps, "change">): ReactNode {
  const choices = useModelChoices();
  const [shown, setShown] = useState<Shown>("waiting");
  const { reply, loadProblem, note, reload } = choices;
  return (
    <main className="desk-main">
      <header className="desk-head">
        <h1>3D models</h1>
      </header>
      <ListChoice reply={reply} shown={shown} onShow={setShown} />
      <ChangeLine note={note ?? change.note} />
      {loadProblem !== null && (
        <TryAgain problem={`The models couldn't be loaded. ${loadProblem}`} heir=".desk-done" onTry={reload} />
      )}
      {!reply && loadProblem === null && <p className="desk-empty">Loading…</p>}
      {reply && shown === "failed" && <FailedModels failed={reply.failed} choices={choices} />}
      {reply && shown === "waiting" && <Waiting choices={choices} />}
    </main>
  );
}

type ListChoiceProps = { reply: ModelReviewsReply | null; shown: Shown; onShow: (shown: Shown) => void };

function ListChoice({ reply, shown, onShow }: ListChoiceProps): ReactNode {
  return (
    <div className="desk-filters" role="group" aria-label="Show">
      <button type="button" aria-pressed={shown === "waiting"} onClick={() => onShow("waiting")}>
        To review{reply && ` (${reply.waiting.total})`}
      </button>
      <button type="button" aria-pressed={shown === "failed"} onClick={() => onShow("failed")}>
        Failed{reply && ` (${reply.failed.total})`}
      </button>
    </div>
  );
}

function Waiting({ choices }: { choices: ModelChoices }): ReactNode {
  return choices.review ? (
    <ReviewBoard review={choices.review} choices={choices} />
  ) : (
    <p className="desk-empty">Nothing waits for a choice. New models show up here once they are made.</p>
  );
}
