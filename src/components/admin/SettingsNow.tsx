import { Fragment } from "react";
import type { ReactNode } from "react";

import { NEW_ACCOUNTS_NAMES } from "../../lib/access-rules.ts";
import type { AccessSettings } from "../../lib/access-rules.ts";
import { explainSignIn, nameSignIn, NEW_ACCOUNTS_MEANINGS } from "./words.ts";

export function SettingsNow({ settings: { newAccounts, isSignInOn } }: { settings: AccessSettings }): ReactNode {
  const shown = [
    ["New accounts", NEW_ACCOUNTS_NAMES[newAccounts], NEW_ACCOUNTS_MEANINGS[newAccounts]],
    ["Sign-in", nameSignIn(isSignInOn), explainSignIn(isSignInOn)],
  ] as const;
  return (
    <>
      {shown.map(([title, value, meaning]) => (
        <Fragment key={title}>
          <h2>{title}</h2>
          <p>
            <strong>{value}</strong>
          </p>
          <p>{meaning}</p>
        </Fragment>
      ))}
      <p>Only a super admin can change these.</p>
    </>
  );
}
