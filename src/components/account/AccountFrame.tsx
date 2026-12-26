import type { ReactNode } from "react";

import { SmallLinks } from "../SmallLinks.tsx";
import { BrandMark } from "./BrandMark.tsx";
import { Room } from "./room/Room.tsx";

export function AccountFrame({ children }: { children: ReactNode }): ReactNode {
  return (
    <div className="account-page">
      <main className="account-pane">
        <h1>
          <BrandMark /> Floorfable
        </h1>
        {children}
      </main>
      <SmallLinks />
      <Room />
    </div>
  );
}
