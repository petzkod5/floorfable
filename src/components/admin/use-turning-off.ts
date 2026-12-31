import { useState } from "react";

import { explainProblem } from "../explain-problem.ts";
import { askToTurnOff } from "./ask-to-turn-off.ts";
import type { Question } from "./person-actions.ts";
import type { SavedSettings } from "./saved-settings.ts";

type TurningOff = {
  question: Question | null;
  ask: () => Promise<string | null>;
  agree: () => Promise<string | null>;
  forget: () => void;
};

const HAS_CHANGED = "This has changed since you were asked. Read it again before you turn sign-in off.";

export function useTurningOff({ change, refresh }: Pick<SavedSettings, "change" | "refresh">): TurningOff {
  const [question, setQuestion] = useState<Question | null>(null);

  async function ask(): Promise<string | null> {
    try {
      setQuestion(await askToTurnOff());
      await refresh();
      return null;
    } catch (error) {
      return explainProblem(error);
    }
  }

  async function agree(): Promise<string | null> {
    try {
      const latest = await askToTurnOff();
      if (latest && latest.text !== question?.text) {
        setQuestion(latest);
        return HAS_CHANGED;
      }
    } catch (error) {
      return explainProblem(error);
    }
    return change({ isSignInOn: false });
  }

  return { question, ask, agree, forget: () => setQuestion(null) };
}
