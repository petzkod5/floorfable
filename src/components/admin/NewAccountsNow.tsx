import type { ReactNode } from "react";

import { NEW_ACCOUNTS_NAMES } from "../../lib/access-rules.ts";
import type { NewAccounts } from "../../lib/access-rules.ts";
import { NEW_ACCOUNTS_MEANINGS } from "./words.ts";

export function NewAccountsNow({ newAccounts }: { newAccounts: NewAccounts }): ReactNode {
  return (
    <>
      <h2>New accounts</h2>
      <p>
        <strong>{NEW_ACCOUNTS_NAMES[newAccounts]}</strong>
      </p>
      <p>{NEW_ACCOUNTS_MEANINGS[newAccounts]}</p>
      <p>Only a super admin can change this.</p>
    </>
  );
}
