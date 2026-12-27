"use client";

import type { ReactElement } from "react";

import type { FableSummary } from "../../lib/fable.ts";
import type { User } from "../../lib/user.ts";
import { SessionProvider } from "../account/SessionProvider.tsx";
import { Studio } from "./Studio.tsx";

export function StudioFrame({ user, fables }: { user: User; fables: FableSummary[] }): ReactElement {
  return (
    <SessionProvider key={user.id} userId={user.id}>
      <Studio user={user} fables={fables} />
    </SessionProvider>
  );
}
