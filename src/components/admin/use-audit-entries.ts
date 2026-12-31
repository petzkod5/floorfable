import { useCallback, useEffect, useState } from "react";

import type { AuditEntry, AuditGroup, AuditPart } from "../../lib/audit.ts";
import { explainProblem } from "../explain-problem.ts";
import { requestAuditPart } from "./admin-api.ts";
import type { AuditQuestion } from "./admin-api.ts";
import { useReturn } from "./use-return.ts";

type Question = Pick<AuditQuestion, "before"> & { isQuiet: boolean };
type Answer = AuditPart & { problem: string | null };
type Loaded = Answer & { answers: Question | null };
type AuditEntries = {
  entries: AuditEntry[];
  hasOlder: boolean;
  isLoading: boolean;
  problem: string | null;
  loadMore: () => void;
};

export function useAuditEntries(group: AuditGroup | null): AuditEntries {
  const [question, setQuestion] = useState<Question>({ before: null, isQuiet: false });
  const [loaded, setLoaded] = useState<Loaded>({ entries: [], older: null, problem: null, answers: null });
  const isAsking = loaded.answers !== question;
  const isLoading = isAsking && !question.isQuiet;
  const { older, problem } = loaded;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load(): Promise<void> {
      const answer = await answerTo({ group, before: question.before }, signal);
      if (!signal.aborted) {
        setLoaded((known) => ({ ...join(known, answer, question), problem: answer.problem, answers: question }));
      }
    }
    void load();
    return () => controller.abort();
  }, [group, question]);

  const lookForNewer = useCallback(() => {
    if (!isAsking) {
      setQuestion({ before: null, isQuiet: true });
    }
  }, [isAsking]);
  useReturn(lookForNewer);

  return {
    entries: loaded.entries,
    hasOlder: older !== null,
    isLoading,
    problem: isLoading ? null : problem,
    loadMore: () => {
      if (!isLoading) {
        setQuestion({ before: problem === null ? older : question.before, isQuiet: false });
      }
    },
  };
}

function join(known: AuditPart, answer: Answer, { before }: Question): AuditPart {
  if (answer.problem !== null) {
    return { entries: known.entries, older: known.older };
  }
  if (before !== null) {
    return { entries: [...known.entries, ...answer.entries], older: answer.older };
  }
  const newest = known.entries[0]?.id;
  const amountNew = answer.entries.findIndex(({ id }) => id === newest);
  return amountNew === -1
    ? { entries: answer.entries, older: answer.older }
    : { entries: [...answer.entries.slice(0, amountNew), ...known.entries], older: known.older };
}

async function answerTo({ group, before }: AuditQuestion, signal: AbortSignal): Promise<Answer> {
  try {
    return { ...(await requestAuditPart({ group, before }, signal)), problem: null };
  } catch (error) {
    return { entries: [], older: null, problem: signal.aborted ? null : explainProblem(error) };
  }
}
