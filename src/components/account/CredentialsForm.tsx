import Link from "next/link";
import type { ReactNode } from "react";

import { AccountForm } from "./AccountForm.tsx";
import { EmailField } from "./EmailField.tsx";
import { PasswordField } from "./PasswordField.tsx";
import { SubmitButton } from "./SubmitButton.tsx";
import type { FindErrorId } from "./use-auth-attempt.ts";

export type Credentials = { email: string; password: string };
type CredentialsFormProps = {
  acceptsUsername: boolean;
  isCreating: boolean;
  working: boolean;
  credentials: Credentials;
  errorIdFor: FindErrorId;
  onChange: (credentials: Credentials) => void;
  onSubmit: () => Promise<void>;
};

export function CredentialsForm(props: CredentialsFormProps): ReactNode {
  const { acceptsUsername, isCreating, working, credentials, errorIdFor, onChange, onSubmit } = props;
  return (
    <AccountForm onSubmit={onSubmit}>
      <EmailField
        acceptsUsername={acceptsUsername}
        isLocked={working}
        value={credentials.email}
        errorId={errorIdFor("email")}
        onChange={(email) => onChange({ ...credentials, email })}
      />
      <PasswordField
        label="Password"
        isNew={isCreating}
        isLocked={working}
        value={credentials.password}
        errorId={errorIdFor("password")}
        onChange={(password) => onChange({ ...credentials, password })}
      />
      <SubmitButton label={isCreating ? "Create account" : "Sign in"} working={working} />
      {!isCreating && (
        <p>
          <Link href="/forgot-password">Forgot password?</Link>
        </p>
      )}
    </AccountForm>
  );
}
