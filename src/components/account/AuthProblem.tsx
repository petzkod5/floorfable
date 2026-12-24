import type { ReactNode } from "react";

type AuthProblemProps = { id?: string; problem: string | null };

export function AuthProblem({ id, problem }: AuthProblemProps): ReactNode {
  return (
    problem !== null && (
      <p className="account-error" id={id} role="alert">
        {problem}
      </p>
    )
  );
}
