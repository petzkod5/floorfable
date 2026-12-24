"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { ReactNode } from "react";

import type { Question } from "./actions.ts";
import styles from "./dialog.module.css";

type ConfirmDialogProps = { question: Question; onClose: () => void; onAgree: () => void };

export function ConfirmDialog({ question, onClose, onAgree }: ConfirmDialogProps): ReactNode {
  const { title, body, button, toType } = question;
  const dialog = useRef<HTMLDialogElement>(null);
  const [typed, setTyped] = useState("");
  const id = useId();
  useEffect(() => dialog.current?.showModal(), []);

  return (
    <dialog ref={dialog} className={styles["dialog"]} aria-labelledby={id} onClose={onClose}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          onAgree();
        }}
      >
        <h2 id={id}>{title}</h2>
        <p>{body}</p>
        {toType !== null && (
          <label>
            Type {toType} to confirm
            <input autoComplete="off" spellCheck={false} value={typed} onChange={(event) => setTyped(event.target.value)} />
          </label>
        )}
        <div>
          <button type="button" onClick={onClose}>
            Keep things as they are
          </button>
          <button type="submit" disabled={toType !== null && typed.trim() !== toType}>
            {button}
          </button>
        </div>
      </form>
    </dialog>
  );
}
