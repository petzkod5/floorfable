"use client";

import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { announceSignedIn } from "./signed-in-user.ts";
import { SessionContext } from "./use-session.ts";

type SessionProviderProps = { userId: string; children: ReactNode };

export function SessionProvider({ userId, children }: SessionProviderProps): ReactNode {
  const [hasEnded, setHasEnded] = useState(false);
  useEffect(() => announceSignedIn(userId), [userId]);
  const session = useMemo(
    () => ({
      wasSignedOut: hasEnded,
      noteSignedOut: () => setHasEnded(true),
      noteSignedIn: () => setHasEnded(false),
    }),
    [hasEnded],
  );
  return <SessionContext value={session}>{children}</SessionContext>;
}
