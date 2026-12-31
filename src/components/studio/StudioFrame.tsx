"use client";

import type { ReactElement } from "react";

import type { FableSummary } from "../../lib/fable.ts";
import type { User } from "../../lib/user.ts";
import { SessionProvider } from "../account/SessionProvider.tsx";
import { Studio } from "./Studio.tsx";

type StudioFrameProps = { user: User; fables: FableSummary[]; wanted: string | null };

if (typeof window !== "undefined" && new URLSearchParams(globalThis.location.search).has("fable")) {
  void import("../stage/Stage.tsx");
}

export function StudioFrame({ user, fables, wanted }: StudioFrameProps): ReactElement {
  return (
    <SessionProvider key={user.id} userId={user.id}>
      <Studio user={user} fables={fables} wanted={wanted} />
    </SessionProvider>
  );
}
