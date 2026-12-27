import { useCallback, useEffect, useRef, useState } from "react";

import { explainProblem } from "./explain-problem.ts";
import { useReturn } from "./use-return.ts";

export type Loaded<Data> = { data: Data; loadedAt: number; version: number };
type State<Data> = { loaded: Loaded<Data> | null; loadProblem: string | null };
type Loading<Data> = State<Data> & { isOutdated: boolean; reload: () => Promise<void> };

export function useLoaded<Data>(load: () => Promise<Data>, version = 0): Loading<Data> {
  const [state, setState] = useState<State<Data>>({ loaded: null, loadProblem: null });
  const { loaded } = state;
  const newest = useRef(0);

  const reload = useCallback(async () => {
    newest.current += 1;
    const turn = newest.current;
    const latest = await loadNow(load, version);
    if (turn === newest.current) {
      setState(latest);
    }
  }, [load, version]);

  useEffect(() => {
    void reload();
  }, [reload]);
  useReturn(reload);

  return { ...state, isOutdated: loaded !== null && loaded.version !== version, reload };
}

async function loadNow<Data>(load: () => Promise<Data>, version: number): Promise<State<Data>> {
  try {
    const data = await load();
    return { loaded: { data, loadedAt: Date.now(), version }, loadProblem: null };
  } catch (error) {
    return { loaded: null, loadProblem: explainProblem(error) };
  }
}
