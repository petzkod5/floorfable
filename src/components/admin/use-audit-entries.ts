import { useEffect, useState } from "react";

import type { AuditEntry, AuditGroup, AuditPart } from "../../lib/audit.ts";
import { requestAuditPart } from "./admin-api.ts";
import type { AuditQuestion } from "./admin-api.ts";
import { explainProblem } from "./explain-problem.ts";

type Question = Pick<AuditQuestion, "before">;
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
  const [question, setQuestion] = useState<Question>({ before: null });
  const [loaded, setLoaded] = useState<Loaded>({ entries: [], older: null, problem: null, answers: null });
  const isLoading = loaded.answers !== question;

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function load(): Promise<void> {
      const answer = await answerTo({ group, before: question.before }, signal);
      if (!signal.aborted) {
        setLoaded(({ entries, older }) => ({
          entries: [...entries, ...answer.entries],
          older: answer.problem === null ? answer.older : older,
          problem: answer.problem,
          answers: question,
        }));
      }
    }
    void load();
    return () => controller.abort();
  }, [group, question]);

  return {
    entries: loaded.entries,
    hasOlder: loaded.older !== null,
    isLoading,
    problem: isLoading ? null : loaded.problem,
    loadMore: () => {
      if (!isLoading) {
        setQuestion({ before: loaded.older });
      }
    },
  };
}

async function answerTo(question: AuditQuestion, signal: AbortSignal): Promise<Answer> {
  try {
    return { ...(await requestAuditPart(question, signal)), problem: null };
  } catch (error) {
    return { entries: [], older: null, problem: signal.aborted ? null : explainProblem(error) };
  }
}
