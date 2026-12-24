import type { ReactNode } from "react";

import { BrandMark } from "../../../account/BrandMark.tsx";
import { useAdmin } from "../AdminWorld.tsx";
import { InviteForm } from "../InviteForm.tsx";
import { Doorway } from "./Doorway.tsx";
import { Guests } from "./Guests.tsx";
import styles from "./guest-list.module.css";
import { RecentChanges } from "./RecentChanges.tsx";

export function GuestList(): ReactNode {
  const { me } = useAdmin();
  return (
    <div className={styles["page"]}>
      <header className={styles["top"]}>
        <a href="#studio">
          <BrandMark /> Back to the studio
        </a>
        <span>{me.email}</span>
      </header>
      <main>
        <Doorway />
        <InviteForm />
        <Guests />
        <RecentChanges />
      </main>
    </div>
  );
}
