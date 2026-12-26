import { useEffect, useEffectEvent, useState } from "react";

import type { StorePage } from "../../lib/store-furniture.ts";
import { useSession } from "../account/use-session.ts";
import { SignedOutError } from "../signed-out-error.ts";
import { explainStoreProblem, requestStorePage } from "./stores-api.ts";

type Question = { search: string; start: number; attempt: number };
type Answer = { to: Question; problem: string | null };
export type StoreSearch = {
  page: StorePage | null;
  isLoading: boolean;
  problem: string | null;
  attempt: number;
  showMore: () => void;
  retry: () => void;
};

const TYPING_PAUSE = 300;

export function useStoreSearch(search: string): StoreSearch {
  const { noteSignedOut } = useSession();
  const [question, setQuestion] = useState<Question>({ search, start: 0, attempt: 0 });
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [page, setPage] = useState<StorePage | null>(null);
  if (question.search !== search) {
    setQuestion({ search, start: 0, attempt: question.attempt });
  }

  const accept = useEffectEvent((found: StorePage) => {
    setPage((now) => (now && question.start > 0 ? joined(now, found) : found));
    setAnswer({ to: question, problem: null });
  });
  const refuse = useEffectEvent((failure: unknown) => {
    if (failure instanceof SignedOutError) {
      noteSignedOut();
    }
    setAnswer({ to: question, problem: explainStoreProblem(failure) });
  });

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load(): Promise<void> {
      try {
        const found = await requestStorePage(question.search, question.start, signal);
        if (!signal.aborted) {
          accept(found);
        }
      } catch (error) {
        if (!signal.aborted) {
          refuse(error);
        }
      }
    }
    const timer = setTimeout(
      () => {
        void load();
      },
      question.start === 0 ? TYPING_PAUSE : 0,
    );
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [question]);

  const isLoading = answer?.to !== question;
  return {
    page,
    isLoading,
    problem: isLoading ? null : answer.problem,
    attempt: question.attempt,
    showMore: () => {
      if (!isLoading && page && page.next !== null) {
        setQuestion({ ...question, start: page.next });
      }
    },
    retry: () => setQuestion({ ...question, attempt: question.attempt + 1 }),
  };
}

function joined(before: StorePage, { products, total, next }: StorePage): StorePage {
  const known = new Set(before.products.map(({ id }) => id));
  return { products: [...before.products, ...products.filter(({ id }) => !known.has(id))], total, next };
}
