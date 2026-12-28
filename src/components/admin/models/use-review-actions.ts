import { useCallback, useState } from "react";

import type { ModelDraft, ModelReview } from "../../../lib/model-reviews.ts";
import type { ModelChoices } from "./use-model-choices.ts";
import { useReviewKeys } from "./use-review-keys.ts";

export type LetteredDraft = {
  letter: string;
  draft: ModelDraft;
  quarterTurns: number;
  isSeen: boolean;
  onTurn: () => void;
};
export type ReviewAction = { letter: string; label: string; run: (() => void) | null };
type ReviewActions = { drafts: LetteredDraft[]; actions: ReviewAction[]; onSeen: (draftId: string) => void };

const FIRST_LETTER = 65;

export function useReviewActions({ job, title, drafts }: ModelReview, choices: ModelChoices): ReviewActions {
  const { choose, skip } = choices;
  const [turns, setTurns] = useState<ReadonlyMap<string, number>>(new Map());
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set());
  const onSeen = useCallback((id: string) => setSeen((before) => new Set(before).add(id)), []);

  function pick({ letter, draft, quarterTurns }: LetteredDraft): void {
    void choose(
      { choice: "picked", job, draft: draft.id, quarterTurns },
      { title, done: `${letter} is picked for ${title}.` },
    );
  }

  function chooseNeither(): void {
    void choose({ choice: "neither", job }, { title, done: `${title} keeps the shape it has today.` });
  }

  function chooseAgain(): void {
    void choose({ choice: "again", job }, { title, done: `New models of ${title} will be made.` });
  }

  const lettered = drafts.map((draft, index) => ({
    letter: String.fromCodePoint(FIRST_LETTER + index),
    draft,
    quarterTurns: turns.get(draft.id) ?? 0,
    isSeen: seen.has(draft.id),
    onTurn: () => setTurns((before) => new Map(before).set(draft.id, ((before.get(draft.id) ?? 0) + 1) % 4)),
  }));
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
