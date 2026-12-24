import { useId, useState } from "react";

import { explain, failureOf } from "./auth-client.ts";
import type { AuthCall, AuthFailure } from "./auth-client.ts";
import { fieldsAtFault } from "./fields-at-fault.ts";
import type { FieldName } from "./fields-at-fault.ts";

export type FindErrorId = (field: FieldName) => string | undefined;

type AuthAttempt = {
  working: boolean;
  problem: string | null;
  problemId: string;
  errorIdFor: FindErrorId;
  attempt: (call: AuthCall) => Promise<AuthFailure | null>;
};

export function useAuthAttempt(firstProblem: string | null = null): AuthAttempt {
  const problemId = useId();
  const [working, setWorking] = useState(false);
  const [problem, setProblem] = useState(firstProblem);
  const [atFault, setAtFault] = useState<FieldName[]>([]);

  async function attempt(call: AuthCall): Promise<AuthFailure | null> {
    setWorking(true);
    setProblem(null);
    setAtFault([]);
    const failure = await failureOf(call);
    setWorking(false);
    setProblem(failure && explain(failure));
    setAtFault(fieldsAtFault(failure?.code));
    return failure;
  }

  return {
    working,
    problem,
    problemId,
    errorIdFor: (field) => (atFault.includes(field) ? problemId : undefined),
    attempt,
  };
}
