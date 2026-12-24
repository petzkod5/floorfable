"use client";

import type { ReactElement } from "react";

import type { User } from "../../lib/user.ts";
import { Masthead } from "../account/Masthead.tsx";
import { SessionProvider } from "../account/SessionProvider.tsx";
import { Studio } from "./Studio.tsx";

export function StudioFrame({ user }: { user: User }): ReactElement {
  return (
    <SessionProvider key={user.id} user={user}>
      <Masthead />
      <Studio user={user} />
    </SessionProvider>
  );
}
