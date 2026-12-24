import type { ReactNode } from "react";

import type { TestAccount } from "../../lib/test-account.ts";

export function TestAccountHint({ account }: { account: TestAccount | null }): ReactNode {
  return (
    account && (
      <p>
        Testing? Sign in as <strong>{account.username}</strong> with the password <strong>{account.password}</strong>.
      </p>
    )
  );
}
