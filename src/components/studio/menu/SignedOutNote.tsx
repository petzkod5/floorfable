import type { ReactNode } from "react";

export function SignedOutNote({ problem }: { problem: string | null }): ReactNode {
  return (
    <div className="note problem">
      <p role="alert">
        You were signed out. Sign in again in a new tab, then come back here.
        {problem !== null && <small>{problem}</small>}
      </p>
      <a className="quiet" href="/login" target="_blank" rel="noreferrer">
        Sign in
      </a>
    </div>
  );
}
