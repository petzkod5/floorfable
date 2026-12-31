import { useCallback, useEffect, useRef, useState } from "react";

import { explainProblem } from "../explain-problem.ts";
import { useReturn } from "./use-return.ts";

export type Loaded<Data> = { data: Data; loadedAt: number; version: number };
type Load<Data> = () => Promise<Data>;
type Found<Data> = { loaded: Loaded<Data> | null; loadProblem: string | null };
type State<Data> = Found<Data> & { foundBy: Load<Data> | null };
type Loading<Data> = Found<Data> & { isOutdated: boolean; reload: () => Promise<void> };

export function useLoaded<Data>(load: Load<Data>, version = 0): Loading<Data> {
  const [state, setState] = useState<State<Data>>({ loaded: null, loadProblem: null, foundBy: null });
  const { loaded, foundBy } = state;
  const loadProblem = foundBy === load ? state.loadProblem : null;
  const newest = useRef(0);

  const reload = useCallback(async () => {
    newest.current += 1;
    const turn = newest.current;
    const latest = await loadNow(load, version);
    if (turn === newest.current) {
      setState({ ...latest, foundBy: load });
    }
  }, [load, version]);

  useEffect(() => {
    void reload();
  }, [reload]);
  useReturn(reload);

  return { loaded, loadProblem, isOutdated: loaded !== null && loaded.version !== version, reload };
}

async function loadNow<Data>(load: Load<Data>, version: number): Promise<Found<Data>> {
  try {
    const data = await load();
    return { loaded: { data, loadedAt: Date.now(), version }, loadProblem: null };
  } catch (error) {
    return { loaded: null, loadProblem: explainProblem(error) };
  }
}
