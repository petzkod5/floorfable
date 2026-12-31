import { useState } from "react";

import type { ModelChoice, ModelReview, ModelReviewsReply } from "../../../lib/model-reviews.ts";
import { explainProblem } from "../../explain-problem.ts";
import { RefusedError } from "../../refused-error.ts";
import { loadModelReviews, saveModelChoice } from "../admin-api.ts";
import { isDoubleClick, noteButtonsChanged } from "../double-click.ts";
import { useLoaded } from "../use-loaded.ts";
import type { ChangeNote } from "../use-person-change.ts";

type Words = { title: string; done: string };
type Outcome = { note: ChangeNote; isOver: boolean };
export type ModelChoices = {
  reply: ModelReviewsReply | null;
  loadProblem: string | null;
  review: ModelReview | null;
  note: ChangeNote | null;
  isWorking: boolean;
  reload: () => Promise<void>;
  choose: (choice: ModelChoice, words: Words) => Promise<void>;
  skip: () => void;
};

const CONFLICT = 409;

export function useModelChoices(): ModelChoices {
  const { loaded, loadProblem, reload } = useLoaded(loadModelReviews);
  const [chosen, setChosen] = useState<ReadonlySet<string>>(new Set());
  const [review, setReview] = useState<ModelReview | null>(null);
  const [note, setNote] = useState<ChangeNote | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const reply = loaded && withoutChosen(loaded.data, chosen);
  const first = reply?.waiting.items[0];

  if (review === null && first) {
    setReview(first);
  }

  function moveOn(from: string): void {
    const items = reply?.waiting.items ?? [];
    const place = items.findIndex(({ job }) => job === from);
    setReview(items[place + 1] ?? items.find(({ job }) => job !== from) ?? null);
    noteButtonsChanged();
  }

  async function choose(choice: ModelChoice, words: Words): Promise<void> {
    if (isWorking || isDoubleClick()) {
      return;
    }
    setIsWorking(true);
    setNote({ text: "Saving…", isProblem: false });
    const { note: latest, isOver } = await save(choice, words);
    setNote(latest);
    setIsWorking(false);
    if (isOver) {
      setChosen((before) => new Set(before).add(choice.job));
      if (review?.job === choice.job) {
        moveOn(choice.job);
      }
      await reload();
    }
  }

  function skip(): void {
    if (review && !isWorking && !isDoubleClick()) {
      setNote(null);
      moveOn(review.job);
    }
  }

  return { reply, loadProblem, review, note, isWorking, reload, choose, skip };
}

async function save(choice: ModelChoice, { title, done }: Words): Promise<Outcome> {
  try {
    await saveModelChoice(choice);
    return { note: { text: done, isProblem: false }, isOver: true };
  } catch (error) {
    const isOver = error instanceof RefusedError && error.status === CONFLICT;
    return { note: { text: `${title}: ${explainProblem(error)}`, isProblem: true }, isOver };
  }
}

function withoutChosen({ waiting, failed }: ModelReviewsReply, chosen: ReadonlySet<string>): ModelReviewsReply {
  return { waiting: leaveOut(waiting, chosen), failed: leaveOut(failed, chosen) };
}

function leaveOut<Item extends { job: string }>(
  { total, items }: { total: number; items: Item[] },
  chosen: ReadonlySet<string>,
): { total: number; items: Item[] } {
  const left = items.filter(({ job }) => !chosen.has(job));
  return { total: total - (items.length - left.length), items: left };
}
