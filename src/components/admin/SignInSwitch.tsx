import { useId, useState } from "react";
import type { ReactNode } from "react";

import { askToTurnOff } from "./ask-to-turn-off.ts";
import { ConfirmDialog } from "./ConfirmDialog.tsx";
import { explainProblem } from "./explain-problem.ts";
import type { Question } from "./person-actions.ts";
import type { SavedSettings } from "./saved-settings.ts";
import { explainSignIn, nameSignIn } from "./words.ts";

type SignInSwitchProps = {
  isSignInOn: boolean;
  wanted: boolean | null;
  problem: string | null;
  onChange: SavedSettings["change"];
  onAsked: SavedSettings["refresh"];
};

export function SignInSwitch(props: SignInSwitchProps): ReactNode {
  const { isSignInOn, wanted, problem: saveProblem, onChange, onAsked } = props;
  const id = useId();
  const [question, setQuestion] = useState<Question | null>(null);
  const [isAsking, setIsAsking] = useState(false);
  const [askProblem, setAskProblem] = useState<string | null>(null);
  const isBusy = wanted !== null || isAsking;
  const problem = askProblem ?? saveProblem;

  async function ask(): Promise<void> {
    setIsAsking(true);
    try {
      setQuestion(await askToTurnOff());
      await onAsked();
    } catch (error) {
      setAskProblem(explainProblem(error));
    }
    setIsAsking(false);
  }

  function flip(): void {
    if (isBusy) {
      return;
    }
    setAskProblem(null);
    void (isSignInOn ? ask() : onChange({ isSignInOn: true }));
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
        aria-disabled={isBusy}
        onClick={flip}
      >
        {nameSignIn(isSignInOn)}
      </button>
      <p id={`${id}-meaning`} role="status">
        {wanted === null ? explainSignIn(isSignInOn) : `Turning sign-in ${wanted ? "on" : "off"}…`}
      </p>
      {problem !== null && (
        <p className="desk-problem" role="alert">
          {problem}
        </p>
      )}
      {question && (
        <ConfirmDialog
          question={question}
          action={{ label: "Turn sign-in off", run: async () => onChange({ isSignInOn: false }) }}
          onClose={() => setQuestion(null)}
        />
      )}
    </>
  );
}
