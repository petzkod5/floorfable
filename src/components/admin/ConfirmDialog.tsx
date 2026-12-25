import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";

import { explainProblem } from "./explain-problem.ts";
import type { Question } from "./person-actions.ts";

import "./confirm-dialog.css";

type ConfirmDialogProps = {
  question: Question;
  action: { label: string; run: (typed: string) => Promise<void> };
  onClose: () => void;
  onDone: () => void;
};

export function ConfirmDialog({ question, action, onClose, onDone }: ConfirmDialogProps): ReactNode {
  const { title, text, toType } = question;
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [typed, setTyped] = useState("");
  const [isWorking, setIsWorking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const isTyped = toType === null || typed.trim().toLowerCase() === toType.toLowerCase();

  useEffect(() => dialog.current?.showModal(), []);

  async function agree(): Promise<void> {
    if (isWorking || !isTyped) {
      return;
    }
    setIsWorking(true);
    setProblem(null);
    try {
      await action.run(typed);
      dialog.current?.close();
      onDone();
    } catch (error) {
      setProblem(explainProblem(error));
    }
    setIsWorking(false);
  }

  return (
    <dialog
      ref={dialog}
      className="confirm-dialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      onClose={onClose}
    >
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void agree();
        }}
      >
        <h2 id={`${id}-title`}>{title}</h2>
        <p id={`${id}-text`}>{text}</p>
        {toType !== null && <TypedAddress address={toType} typed={typed} onType={setTyped} />}
        {problem !== null && (
          <p className="desk-problem" role="alert">
            {problem}
          </p>
        )}
        <footer>
          <button type="button" onClick={() => dialog.current?.close()}>
            Cancel
          </button>
          <button type="submit" disabled={!isTyped} aria-disabled={isWorking}>
            {isWorking ? "One moment…" : action.label}
          </button>
        </footer>
      </form>
    </dialog>
  );
}

type TypedAddressProps = { address: string; typed: string; onType: (typed: string) => void };

function TypedAddress({ address, typed, onType }: TypedAddressProps): ReactNode {
  return (
    <label>
      <span>
        Type <strong>{address}</strong> to confirm
      </span>
      <input
        autoCapitalize="none"
        autoComplete="off"
        spellCheck={false}
        value={typed}
        onChange={(event) => onType(event.target.value)}
      />
    </label>
  );
}
