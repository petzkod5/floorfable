"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";

import { watchSignedIn } from "./signed-in-user.ts";
import { SessionContext } from "./use-session.ts";

type SessionProviderProps = { userId: string; children: ReactNode };

export function SessionProvider({ userId, children }: SessionProviderProps): ReactNode {
  const [hasEnded, setHasEnded] = useState(false);
  const [isInBrowser, setIsInBrowser] = useState(true);
  useEffect(() => watchSignedIn(userId, setIsInBrowser), [userId]);
  const noteSignedOut = useCallback(() => setHasEnded(true), []);
  const noteSignedIn = useCallback(() => setHasEnded(false), []);
  const session = useMemo(
    () => ({
      userId,
      isSignedIn: isInBrowser && !hasEnded,
      wasSignedOut: hasEnded,
      noteSignedOut,
      noteSignedIn,
    }),
    [userId, isInBrowser, hasEnded, noteSignedOut, noteSignedIn],
  );
  return <SessionContext value={session}>{children}</SessionContext>;
}
