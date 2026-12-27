import type { ReactNode } from "react";

import type { User } from "../../../lib/user.ts";
import { authClient } from "../../account/auth-client.ts";
import { announceSignedIn } from "../../account/signed-in-user.ts";
import { useAuthAttempt } from "../../account/use-auth-attempt.ts";
import type { Saving } from "../saving/use-saving.ts";

type AccountRowProps = { user: User; saving: Saving; onSignOut: () => void };

export function AccountRow({ user, saving, onSignOut }: AccountRowProps): ReactNode {
  const { working, problem, attempt } = useAuthAttempt();

  async function signOut(): Promise<void> {
    onSignOut();
    const leaving = await saving.leave();
    if (leaving === "stay") {
      return;
    }
    const failure = await attempt(async () => authClient.signOut());
    if (!failure) {
      if (leaving === "left" || saving.autosave.isSettled) {
        saving.autosave.letGo();
      }
      announceSignedIn(null);
      globalThis.location.replace("/login");
    }
  }

  return (
    <>
      <div className="account-row">
        <span className="avatar" aria-hidden="true">
          {user.email.charAt(0).toUpperCase()}
        </span>
        <p>
          <small>Signed in as</small>
          {user.email}
        </p>
        <button
          type="button"
          className="quiet"
          disabled={working}
          onClick={() => {
            void signOut();
          }}
        >
          {working ? "Signing out…" : "Sign out"}
        </button>
      </div>
      {problem !== null && (
        <p className="menu-message problem" role="alert">
          Couldn&apos;t sign out. Try again.
        </p>
      )}
    </>
  );
}
