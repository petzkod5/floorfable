"use client";

import { useState } from "react";
import type { ReactNode } from "react";

import type { Answer, JoinRefusal } from "../../lib/access-rules.ts";
import { withNext } from "../../lib/redirect.ts";
import type { SignInButton } from "../../lib/sign-in-button.ts";
import { emailFor } from "../../lib/test-account.ts";
import type { TestAccount } from "../../lib/test-account.ts";
import { authClient } from "./auth-client.ts";
import { AuthProblem } from "./AuthProblem.tsx";
import { CheckEmail } from "./CheckEmail.tsx";
import { CredentialsForm } from "./CredentialsForm.tsx";
import { OtherWayIn } from "./OtherWayIn.tsx";
import { ProviderButtons } from "./ProviderButtons.tsx";
import { TestAccountHint } from "./TestAccountHint.tsx";
import { useAuthAttempt } from "./use-auth-attempt.ts";
import { Welcome } from "./Welcome.tsx";

type AuthFormProps = {
  isCreating: boolean;
  isInvited: boolean;
  next: string;
  newcomers: Answer<JoinRefusal>;
  buttons: SignInButton[];
  testAccount: TestAccount | null;
  problem: string | null;
};

export function AuthForm(props: AuthFormProps): ReactNode {
  const { isCreating, isInvited, next, newcomers, buttons, testAccount, problem: firstProblem } = props;
  const [credentials, setCredentials] = useState({ email: "", password: "" });
  const [isEmailSent, setIsEmailSent] = useState(false);
  const { working, problem, problemId, errorIdFor, attempt } = useAuthAttempt(firstProblem);
  const email = emailFor(credentials.email, testAccount);
  const callbackURL = withNext("/login", next);

  async function submit(): Promise<void> {
    const details = { ...credentials, email, callbackURL };
    const failure = await attempt(async () =>
      isCreating
        ? authClient.signUp.email({ ...details, name: email.replace(/@.*$/u, "") })
        : authClient.signIn.email(details),
    );
    setIsEmailSent(failure ? failure.code === "EMAIL_NOT_VERIFIED" : isCreating);
  }

  if (isEmailSent) {
    return (
      <CheckEmail
        onResend={async () => authClient.sendVerificationEmail({ email, callbackURL })}
        onBack={() => setIsEmailSent(false)}
      >
        We sent a link to <strong>{email}</strong>. Open it to finish signing in.
      </CheckEmail>
    );
  }

  return (
    <>
      {isCreating && <Welcome isInvited={isInvited} buttons={buttons} />}
      <TestAccountHint account={testAccount} />
      <AuthProblem id={problemId} problem={problem} />
      <CredentialsForm
        acceptsUsername={testAccount !== null}
        isCreating={isCreating}
        working={working}
        credentials={credentials}
        errorIdFor={errorIdFor}
        onChange={setCredentials}
        onSubmit={submit}
      />
      <ProviderButtons
        buttons={buttons}
        next={next}
        working={working}
        onAttempt={(call) => {
          void attempt(call);
        }}
      />
      <OtherWayIn isCreating={isCreating} next={next} newcomers={newcomers} />
    </>
  );
}
