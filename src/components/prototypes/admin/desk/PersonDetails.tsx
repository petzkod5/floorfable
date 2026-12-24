import type { ReactNode } from "react";

import { CloseIcon } from "../../../Icons.tsx";
import { ActionButtons } from "../ActionButtons.tsx";
import { actionsFor } from "../actions.ts";
import { useAdmin } from "../AdminWorld.tsx";
import { staysThrough } from "../rules.ts";
import { describePerson, describeTime, ROLE_NAMES } from "../words.ts";
import type { Person } from "../world.ts";
import styles from "./person-details.module.css";

export function PersonDetails({ id, onClose }: { id: string; onClose: () => void }): ReactNode {
  const { world, me } = useAdmin();
  const person = world.people.find((other) => other.id === id);
  if (!person) {
    return null;
  }
  const actions = actionsFor(me, person);
  const facts = [
    ["Role", ROLE_NAMES[person.role]],
    ["Status", describePerson(world, person)],
    ["Joined", describeTime(person.joinedAt)],
    ["Signs in with", person.way],
    ["Invited by", person.invitedBy ?? "Nobody"],
    ["Fables", String(person.fables)],
    ["In an emergency", describeEmergency(person)],
  ] as const;
  const history = world.log.filter(({ about }) => about === person.email);

  return (
    <aside className={styles["details"]} aria-label={person.email}>
      <header>
        <h2>{person.email}</h2>
        <button type="button" aria-label="Close" onClick={onClose}>
          <CloseIcon />
        </button>
      </header>
      <dl>
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <div className={styles["actions"]}>
        <ActionButtons actions={actions} />
        {actions.length === 0 && (
          <p>{person.role === "super" ? "Super admins are set on the server." : "Only a super admin can change an admin."}</p>
        )}
      </div>
      {history.length > 0 && (
        <section>
          <h3>History</h3>
          {history.map(({ id: entryId, at, by, did }) => (
            <p key={entryId}>
              {by} {did} <small>{describeTime(at)}</small>
            </p>
          ))}
        </section>
      )}
    </aside>
  );
}

function describeEmergency(person: Person): string {
  if (staysThrough(person)) {
    return "Stays signed in";
  }
  return person.role === "admin" ? "Signed out, can sign back in" : "Signed out";
}
