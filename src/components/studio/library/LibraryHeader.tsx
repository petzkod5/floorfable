import Link from "next/link";
import type { ReactNode } from "react";

import { mayOpenPanel } from "../../../lib/access-rules.ts";
import type { User } from "../../../lib/user.ts";
import { LogoMark } from "../../Icons.tsx";
import { PopupButton } from "../../PopupButton.tsx";
import type { Saving } from "../saving/use-saving.ts";
import { AccountRow } from "./AccountRow.tsx";

type LibraryHeaderProps = { user: User; saving: Saving; onSignOut: () => void };

export function LibraryHeader({ user, saving, onSignOut }: LibraryHeaderProps): ReactNode {
  return (
    <header className="library-bar">
      <LogoMark size={28} />
      <strong>Floorfable</strong>
      {mayOpenPanel(user.role) && (
        <Link href="/admin" prefetch={false}>
          Admin
        </Link>
      )}
      <PopupButton
        look="account-button"
        label={`Account of ${user.email}`}
        place="below-end"
        renderFace={() => <span className="avatar">{user.email.charAt(0).toUpperCase()}</span>}
        renderContent={() => <AccountRow user={user} saving={saving} onSignOut={onSignOut} />}
      />
    </header>
  );
}
