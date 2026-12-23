"use client";

import Link from "next/link";
import { useState } from "react";
import type { ReactNode } from "react";

import { withNext } from "../../lib/redirect.ts";
import type { SignInButton } from "../../lib/sign-in-button.ts";
import { emailFor } from "../../lib/test-account.ts";
import type { TestAccount } from "../../lib/test-account.ts";
import { authClient } from "./auth-client.ts";
import { AuthProblem } from "./AuthProblem.tsx";
import { CheckEmail } from "./CheckEmail.tsx";
import { CredentialsForm } from "./CredentialsForm.tsx";
import { ProviderButtons } from "./ProviderButtons.tsx";
import { TestAccountHint } from "./TestAccountHint.tsx";
import { useAuthAttempt } from "./use-auth-attempt.ts";

type AuthFormProps = {
  isCreating: boolean;
  next: string;
  buttons: SignInButton[];
  testAccount: TestAccount | null;
  problem: string | null;
};

export function AuthForm(props: AuthFormProps): ReactNode {
  const { isCreating, next, buttons, testAccount, problem: firstProblem } = props;
  const [credentials, setCredentials] = useState({ email: "", password: "" });
  const [isEmailSent, setIsEmailSent] = useState(false);
  const { working, problem, attempt } = useAuthAttempt(firstProblem);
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
      <p className="account-lead">
        {isCreating
          ? "Create an account to walk through your own floor plans."
          : "Sign in to walk through your own floor plans."}
      </p>
      <AuthProblem problem={problem} />
      <ProviderButtons
        buttons={buttons}
        next={next}
        working={working}
        onAttempt={(call) => {
          void attempt(call);
        }}
      />
      <TestAccountHint account={testAccount} />
      <CredentialsForm
        acceptsUsername={testAccount !== null}
        isCreating={isCreating}
        working={working}
        credentials={credentials}
        onChange={setCredentials}
        onSubmit={submit}
      />
      <OtherWayIn isCreating={isCreating} next={next} />
    </>
  );
}

function OtherWayIn({ isCreating, next }: Pick<AuthFormProps, "isCreating" | "next">): ReactNode {
  return (
    <p>
      {isCreating ? "Already have an account?" : "New here?"}{" "}
      <Link href={withNext(isCreating ? "/login" : "/signup", next)}>
        {isCreating ? "Sign in" : "Create an account"}
      </Link>
    </p>
  );
}
