import { useId, useState } from "react";
import type { ReactNode } from "react";

import { foreseeEmergency, saveSignIn } from "./admin-api.ts";
import { askToTurnOff } from "./ask-to-turn-off.ts";
import { ConfirmDialog } from "./ConfirmDialog.tsx";
import { explainProblem } from "./explain-problem.ts";
import type { Question } from "./person-actions.ts";
import { explainSignIn, nameSignIn } from "./words.ts";

type SignInSwitchProps = { isSignInOn: boolean; onSaved: (isSignInOn: boolean) => void };

export function SignInSwitch({ isSignInOn, onSaved }: SignInSwitchProps): ReactNode {
  const id = useId();
  const [question, setQuestion] = useState<Question | null>(null);
  const [isWorking, setIsWorking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);

  async function flip(): Promise<void> {
    if (isWorking) {
      return;
    }
    setIsWorking(true);
    setProblem(null);
    try {
      if (isSignInOn) {
        setQuestion(askToTurnOff(await foreseeEmergency()));
      } else {
        await saveSignIn(true);
        onSaved(true);
      }
    } catch (error) {
      setProblem(explainProblem(error));
    }
    setIsWorking(false);
  }

  return (
    <>
      <h2 id={`${id}-title`}>Sign-in</h2>
      <button
        type="button"
        role="switch"
        className="desk-switch"
        aria-checked={isSignInOn}
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-meaning`}
        aria-disabled={isWorking}
        onClick={() => {
          void flip();
        }}
      >
        {nameSignIn(isSignInOn)}
      </button>
      <p id={`${id}-meaning`} role="status">
        {explainSignIn(isSignInOn)}
      </p>
      {problem !== null && (
        <p className="desk-problem" role="alert">
          {problem}
        </p>
      )}
      {question && (
        <ConfirmDialog
          question={question}
          action={{ label: "Turn sign-in off", run: async () => saveSignIn(false) }}
          onClose={() => setQuestion(null)}
          onDone={() => onSaved(false)}
        />
      )}
    </>
  );
}
