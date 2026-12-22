import type { ReactNode } from "react";

import { Masthead } from "../../components/account/Masthead.tsx";
import { signedInUser } from "../../server/signed-in-user.ts";

import "./masthead.css";

export default async function StudioLayout({ children }: { children: ReactNode }): Promise<ReactNode> {
  return (
    <>
      <Masthead user={await signedInUser()} />
      {children}
    </>
  );
}
