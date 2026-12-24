import type { MouseEvent, ReactNode } from "react";

type SubmitButtonProps = { label: string; working: boolean };

export function SubmitButton({ label, working }: SubmitButtonProps): ReactNode {
  return (
    <button type="submit" className="primary" aria-disabled={working} onClick={working ? sendNothing : undefined}>
      {working && <span className="spinner" aria-hidden="true" />}
      {working ? "One moment…" : label}
    </button>
  );
}

function sendNothing(event: MouseEvent<HTMLButtonElement>): void {
  event.preventDefault();
}
