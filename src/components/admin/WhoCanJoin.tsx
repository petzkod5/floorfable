import type { ReactNode } from "react";

import type { AccessSettings } from "../../lib/access-rules.ts";
import { NEW_ACCOUNTS } from "./words.ts";

export function WhoCanJoin({ settings }: { settings: AccessSettings }): ReactNode {
  const people = [
    ["People without an invite", NEW_ACCOUNTS[settings.newAccounts].strangers],
    ["People with an account", "Sign in as before"],
    ["Super admins, listed in ADMIN_EMAILS on the server", "Can always join, with another service or Forgot password?"],
  ] as const;
  return (
    <>
      <header className="desk-head">
        <h1>Who can join</h1>
      </header>
      <table className="desk-table">
        <thead>
          <tr>
            <th scope="col">Who</th>
            <th scope="col">What they can do now</th>
          </tr>
        </thead>
        <tbody>
          {people.map(([who, can]) => (
            <tr key={who}>
              <td>{who}</td>
              <td>{can}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
