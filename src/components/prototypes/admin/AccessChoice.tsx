import type { ReactNode } from "react";

import { useAdmin } from "./AdminWorld.tsx";
import { setNewAccounts } from "./changes.ts";
import { mayRunAccess } from "./rules.ts";
import { ACCOUNT_CHOICES, NEW_ACCOUNT_KEYS } from "./words.ts";

export function AccessChoice({ className }: { className: string | undefined }): ReactNode {
  const { world, me, apply } = useAdmin();
  return (
    <div className={className} role="group" aria-label="New accounts">
      {NEW_ACCOUNT_KEYS.map((key) => (
        <button
          key={key}
          type="button"
          aria-pressed={world.newAccounts === key}
          disabled={!mayRunAccess(me)}
          onClick={() => apply(setNewAccounts(key))}
        >
          {ACCOUNT_CHOICES[key]}
        </button>
      ))}
    </div>
  );
}
