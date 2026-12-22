import type { ReactNode } from "react";

import { Masthead } from "../../components/account/Masthead.tsx";
import { SessionProvider } from "../../components/account/SessionProvider.tsx";
import { signedInUser } from "../../server/signed-in-user.ts";

import "./masthead.css";

export default async function StudioLayout({ children }: { children: ReactNode }): Promise<ReactNode> {
  return (
    <SessionProvider user={await signedInUser()}>
      <Masthead />
      {children}
    </SessionProvider>
  );
}
