"use client";

import Link from "next/link";
import { useState } from "react";
import type { ReactNode } from "react";

import { AccountForm } from "./AccountForm.tsx";
import { authClient } from "./auth-client.ts";
import type { AuthCall } from "./auth-client.ts";
import { AuthProblem } from "./AuthProblem.tsx";
import { CheckEmail } from "./CheckEmail.tsx";
import { EmailField } from "./EmailField.tsx";
import { SubmitButton } from "./SubmitButton.tsx";
import { useAuthAttempt } from "./use-auth-attempt.ts";

export function ForgotPassword(): ReactNode {
  const [email, setEmail] = useState("");
  const [sentTo, setSentTo] = useState<string | null>(null);
  const { working, problem, problemId, errorIdFor, attempt } = useAuthAttempt();

  async function submit(): Promise<void> {
    const wanted = email.trim();
    const failure = await attempt(askForLink(wanted));
    setSentTo(failure ? null : wanted);
  }

  if (sentTo !== null) {
    return (
      <CheckEmail onResend={askForLink(sentTo)} onBack={() => setSentTo(null)}>
        If <strong>{sentTo}</strong> has an account, look there for a link to set a new password.
      </CheckEmail>
    );
  }

  return (
    <>
      <header>
        <h2>Forgot your password?</h2>
        <p>Enter your email and we&apos;ll send a link to set a new one.</p>
      </header>
      <AuthProblem id={problemId} problem={problem} />
      <AccountForm onSubmit={submit}>
        <EmailField isLocked={working} value={email} errorId={errorIdFor("email")} onChange={setEmail} />
        <SubmitButton label="Send the link" working={working} />
      </AccountForm>
      <p>
        <Link href="/login">Back to sign in</Link>
      </p>
    </>
  );
}

function askForLink(email: string): AuthCall {
  return async () => authClient.requestPasswordReset({ email, redirectTo: "/reset-password" });
}
