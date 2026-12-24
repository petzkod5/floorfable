import { useState } from "react";
import type { ReactNode } from "react";

import { AuditLog } from "./AuditLog.tsx";
import styles from "./desk.module.css";
import { InvitesTable } from "./InvitesTable.tsx";
import { PeopleTable } from "./PeopleTable.tsx";
import { PersonDetails } from "./PersonDetails.tsx";
import { Rail } from "./Rail.tsx";

export type Section = "people" | "invites" | "log";

export function Desk(): ReactNode {
  const [section, setSection] = useState<Section>("people");
  const [chosenId, setChosenId] = useState<string | null>(null);
  return (
    <div className={styles["desk"]}>
      <Rail section={section} onGo={setSection} />
      <main className={styles["main"]}>
        {section === "people" && <PeopleTable chosenId={chosenId} onChoose={setChosenId} />}
        {section === "invites" && <InvitesTable />}
        {section === "log" && <AuditLog />}
      </main>
      {section === "people" && chosenId !== null && (
        <PersonDetails id={chosenId} onClose={() => setChosenId(null)} />
      )}
    </div>
  );
}
