"use client";

import Link from "next/link";
import { useState } from "react";
import type { ReactNode } from "react";

import type { Answer, SignInRefusal } from "../../lib/access-rules.ts";
import { BLOCKED, explainErrorCode } from "../../lib/auth-messages.ts";
import { AccountForm } from "./AccountForm.tsx";
import { authClient } from "./auth-client.ts";
import { AuthProblem } from "./AuthProblem.tsx";
import { PasswordChosen } from "./PasswordChosen.tsx";
import { PasswordField } from "./PasswordField.tsx";
import { SubmitButton } from "./SubmitButton.tsx";
import { useAuthAttempt } from "./use-auth-attempt.ts";

type PasswordLink = { token: string; answer: Answer<SignInRefusal> };

export function ResetPassword({ link }: { link: PasswordLink | null }): ReactNode {
  const [password, setPassword] = useState("");
  const [chosenAs, setChosenAs] = useState<PasswordLink["answer"] | null>(null);
  const { working, problem, problemId, errorIdFor, attempt } = useAuthAttempt();

  if (chosenAs !== null) {
    return <PasswordChosen answer={chosenAs} />;
  }

  if (!link) {
    return (
      <div className="account-message">
        <h2>Choose a password</h2>
        <AuthProblem problem={explainErrorCode("INVALID_TOKEN")} />
        <Link href="/forgot-password">Ask for a new link</Link>
      </div>
    );
  }

  const { token, answer } = link;
  const isJoining = answer === "UNCONFIRMED";

  async function submit(): Promise<void> {
    const failure = await attempt(async () => authClient.resetPassword({ newPassword: password, token }));
    setChosenAs(failure ? null : answer);
  }

  return (
    <>
      <header>
        <h2>{isJoining ? "Choose a password" : "Set a new password"}</h2>
        {isJoining && (
          <p>This is the last step to join. If you already chose one while signing up, the new one replaces it.</p>
        )}
        {answer === BLOCKED && <p>{explainErrorCode(answer)}</p>}
      </header>
      <AuthProblem id={problemId} problem={problem} />
      <AccountForm onSubmit={submit}>
        <PasswordField
          label={isJoining ? "Password" : "New password"}
          isNew
          isLocked={working}
          value={password}
          errorId={errorIdFor("password")}
          onChange={setPassword}
        />
        <SubmitButton label={isJoining ? "Finish joining" : "Change password"} working={working} />
      </AccountForm>
      <p>
        <Link href="/forgot-password">Ask for a new link</Link>
      </p>
    </>
  );
}
