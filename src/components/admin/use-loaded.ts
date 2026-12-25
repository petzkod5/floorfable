import { useCallback, useEffect, useRef, useState } from "react";

import { explainProblem } from "./explain-problem.ts";

type Loaded<Data> = { data: Data; loadedAt: number };
type Loading<Data> = { loaded: Loaded<Data> | null; loadProblem: string | null; reload: () => void };

export function useLoaded<Data>(load: () => Promise<Data>): Loading<Data> {
  const [loaded, setLoaded] = useState<Loaded<Data> | null>(null);
  const [loadProblem, setLoadProblem] = useState<string | null>(null);
  const newest = useRef(0);

  const reload = useCallback(() => {
    newest.current += 1;
    const turn = newest.current;
    async function loadAgain(): Promise<void> {
      try {
        const data = await load();
        if (turn === newest.current) {
          setLoaded({ data, loadedAt: Date.now() });
          setLoadProblem(null);
        }
      } catch (error) {
        if (turn === newest.current) {
          setLoadProblem(explainProblem(error));
        }
      }
    }
    void loadAgain();
  }, [load]);

  useEffect(() => {
    reload();
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, [reload]);

  return { loaded, loadProblem, reload };
}
