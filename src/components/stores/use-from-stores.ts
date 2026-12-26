import { useEffect, useEffectEvent, useState } from "react";

import { useSession } from "../account/use-session.ts";
import { SignedOutError } from "../signed-out-error.ts";
import { explainStoreProblem } from "./stores-api.ts";

export type FromStores<Data> = { status: "loading" } | { status: "ready"; data: Data } | { status: "failed" };
type Answer<Data> = { to: string; reply: FromStores<Data> };

const LOADING = { status: "loading" } as const;

export function useFromStores<Data>(
  question: string,
  load: (signal: AbortSignal) => Promise<Data>,
  wait = 0,
): FromStores<Data> {
  const [answer, setAnswer] = useState<Answer<Data> | null>(null);
  const { noteSignedOut } = useSession();
  const loadNow = useEffectEvent(load);
  const refuse = useEffectEvent((problem: unknown) => {
    explainStoreProblem(problem);
    if (problem instanceof SignedOutError) {
      noteSignedOut();
    }
    setAnswer({ to: question, reply: { status: "failed" } });
  });

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    async function ask(): Promise<void> {
      try {
        const data = await loadNow(signal);
        if (!signal.aborted) {
          setAnswer({ to: question, reply: { status: "ready", data } });
        }
      } catch (error) {
        if (!signal.aborted) {
          refuse(error);
        }
      }
    }
    const timer = setTimeout(() => {
      void ask();
    }, wait);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [question, wait]);

  return answer?.to === question ? answer.reply : LOADING;
}
