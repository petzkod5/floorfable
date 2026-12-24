"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";

import { SessionContext } from "./use-session.ts";

export function SessionProvider({ children }: { children: ReactNode }): ReactNode {
  const [hasEnded, setHasEnded] = useState(false);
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
