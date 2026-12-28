import { useCallback, useState } from "react";

import { explainProblem, wasRefused } from "../explain-problem.ts";
import { noteButtonsChanged } from "./double-click.ts";
import type { PersonAction } from "./person-actions.ts";

export type ChangeNote = { text: string; isProblem: boolean };
type State = { note: ChangeNote | null; isWorking: boolean; finished: number };
export type PersonChange = State & {
  run: (action: PersonAction, typed: string) => Promise<string | null>;
  dismiss: () => void;
};

export function usePersonChange(): PersonChange {
  const [state, setState] = useState<State>({ note: null, isWorking: false, finished: 0 });
  const { isWorking } = state;

  async function run(action: PersonAction, typed: string): Promise<string | null> {
    if (isWorking) {
      return null;
    }
    const waiting = { text: `Changing ${action.about}…`, isProblem: false };
    setState(({ finished }) => ({ note: waiting, isWorking: true, finished }));
    const problem = await findProblem(action, typed);
    const note = { text: problem ?? action.done, isProblem: problem !== null };
    noteButtonsChanged();
    setState(({ finished }) => ({ note, isWorking: false, finished: finished + 1 }));
    return problem;
  }

  const dismiss = useCallback(() => {
    setState((now) => (now.isWorking ? now : { ...now, note: null }));
  }, []);

  return { ...state, run, dismiss };
}

async function findProblem({ label, about, run }: PersonAction, typed: string): Promise<string | null> {
  try {
    await run(typed);
    return null;
  } catch (error) {
    const problem = explainProblem(error);
    return wasRefused(error)
      ? `“${label}” didn't work for ${about}. ${problem}`
      : `“${label}” may not have worked for ${about}. ${problem}`;
  }
}
