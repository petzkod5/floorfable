import type { ReactNode } from "react";

import { MenuView } from "../../../studio/menu/MenuView.tsx";
import { ActionButtons } from "../ActionButtons.tsx";
import { actionsFor } from "../actions.ts";
import { useAdmin } from "../AdminWorld.tsx";
import { staysThrough } from "../rules.ts";
import { count, describePerson, describeTime, ROLE_NAMES } from "../words.ts";
import type { GoTo } from "./StudioMenu.tsx";
import styles from "./studio-menu.module.css";

export function PersonPage({ id, goTo }: { id: string; goTo: GoTo }): ReactNode {
  const { world, me } = useAdmin();
  const person = world.people.find((other) => other.id === id);
  if (!person) {
    return (
      <MenuView title="Deleted" onBack={() => goTo("people")}>
        <p>This account is gone.</p>
      </MenuView>
    );
  }
  const actions = actionsFor(me, person);
  return (
    <MenuView title={person.email} onBack={() => goTo("people")}>
      <p>
        {ROLE_NAMES[person.role]}. {describePerson(world, person)}. {count(person.fables, "Fable")}.
      </p>
      <p className="setting-note">
        Joined {describeTime(person.joinedAt)} with {person.way}.{" "}
        {staysThrough(person) ? "Stays signed in during an emergency." : "Signed out in an emergency."}
      </p>
      <div className={styles["stack"]}>
        <ActionButtons actions={actions} />
        {actions.length === 0 && <p className="menu-message">You can&apos;t change this account.</p>}
      </div>
    </MenuView>
  );
}
