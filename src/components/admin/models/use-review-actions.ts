import { packGlass } from "../../../lib/glass-marks.ts";
import type { ModelReview } from "../../../lib/model-reviews.ts";
import { useDraftMarks } from "./use-draft-marks.ts";
import type { LetteredDraft } from "./use-draft-marks.ts";
import type { ModelChoices } from "./use-model-choices.ts";
import { useReviewKeys } from "./use-review-keys.ts";

export type ReviewAction = { letter: string; label: string; run: (() => void) | null };
type ReviewActions = { drafts: LetteredDraft[]; actions: ReviewAction[]; onSeen: (draftId: string) => void };

export function useReviewActions({ job, title, drafts }: ModelReview, choices: ModelChoices): ReviewActions {
  const { choose, skip } = choices;
  const { drafts: lettered, onSeen } = useDraftMarks(drafts);

  function pick({ letter, draft, quarterTurns, glass }: LetteredDraft): void {
    void choose(
      {
        choice: "picked",
        job,
        draft: draft.id,
        quarterTurns,
        ...(glass.marked.size > 0 && { glass: packGlass(glass) }),
      },
      { title, done: `${letter} is picked for ${title}.` },
    );
  }

  function chooseNeither(): void {
    void choose({ choice: "neither", job }, { title, done: `${title} keeps the shape it has today.` });
  }

  function chooseAgain(): void {
    void choose({ choice: "again", job }, { title, done: `New models of ${title} will be made.` });
  }

  const actions: ReviewAction[] = [
    ...lettered.map((one) => ({
      letter: one.letter,
      label: `Pick ${one.letter}`,
      run: one.isSeen ? () => pick(one) : null,
    })),
    { letter: "N", label: "Neither", run: chooseNeither },
    { letter: "T", label: "Try again", run: chooseAgain },
    { letter: "S", label: "Skip", run: skip },
  ];

  useReviewKeys(({ letter, hasShift }) => {
    if (hasShift) {
      lettered.find((one) => one.letter === letter && one.isSeen)?.onTurn();
    } else {
      actions.find((action) => action.letter === letter)?.run?.();
    }
  });

  return { drafts: lettered, actions, onSeen };
}
