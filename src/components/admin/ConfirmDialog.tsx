import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";

import { isDoubleClick, noteButtonsChanged } from "./double-click.ts";
import type { Question } from "./person-actions.ts";
import { stayOpenWhile } from "./stay-open.ts";

import "./confirm-dialog.css";

type ConfirmDialogProps = {
  question: Question;
  action: { label: string; run: (typed: string) => Promise<string | null> };
  onClose: () => void;
};

export function ConfirmDialog({ question, action, onClose }: ConfirmDialogProps): ReactNode {
  const { title, text, toType } = question;
  const dialog = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [typed, setTyped] = useState("");
  const [isWorking, setIsWorking] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const { onCancel, onKeyDown } = stayOpenWhile(isWorking);
  const isTyped = toType === null || typed.trim().toLowerCase() === toType.toLowerCase();

  useEffect(() => {
    dialog.current?.showModal();
    noteButtonsChanged();
  }, []);

  async function agree(): Promise<void> {
    if (isWorking || !isTyped || isDoubleClick()) {
      return;
    }
    setIsWorking(true);
    setProblem(null);
    const found = await action.run(typed);
    if (found === null) {
      dialog.current?.close();
    }
    setProblem(found);
    setIsWorking(false);
  }

  return (
    <dialog
      ref={dialog}
      className="panel confirm-dialog"
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-text`}
      onCancel={onCancel}
      onKeyDown={onKeyDown}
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
        <Answers
          label={action.label}
          isTyped={isTyped}
          isWorking={isWorking}
          onCancel={() => dialog.current?.close()}
        />
      </form>
    </dialog>
  );
}

type AnswersProps = { label: string; isTyped: boolean; isWorking: boolean; onCancel: () => void };

function Answers({ label, isTyped, isWorking, onCancel }: AnswersProps): ReactNode {
  return (
    <footer>
      <button type="button" className="quiet" disabled={isWorking} onClick={onCancel}>
        Cancel
      </button>
      <button type="submit" className="quiet" disabled={!isTyped} aria-disabled={isWorking}>
        {isWorking ? "One moment…" : label}
      </button>
    </footer>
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
