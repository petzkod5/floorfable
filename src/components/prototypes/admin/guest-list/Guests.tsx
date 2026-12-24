import { useState } from "react";
import type { ReactNode } from "react";

import { actionsFor, actionsForInvite } from "../actions.ts";
import { useAdmin } from "../AdminWorld.tsx";
import { CopyLink } from "../CopyLink.tsx";
import { stateOf } from "../rules.ts";
import { count, describeInvite, describePerson, describeTime, ROLE_NAMES } from "../words.ts";
import type { Invite, Person } from "../world.ts";
import { GuestRow } from "./GuestRow.tsx";
import styles from "./guests.module.css";

export function Guests(): ReactNode {
  const { world, me } = useAdmin();
  const [openId, setOpenId] = useState<string | null>(null);
  const invites = world.invites.filter((invite) => ["waiting", "expired"].includes(stateOf(world, invite)));

  function rowFor(id: string): { isOpen: boolean; onToggle: () => void } {
    return { isOpen: openId === id, onToggle: () => setOpenId(openId === id ? null : id) };
  }

  function inviteRow(invite: Invite): ReactNode {
    const isWaiting = stateOf(world, invite) === "waiting";
    return (
      <GuestRow
        key={`invite-${invite.id}`}
        {...rowFor(`invite-${invite.id}`)}
        email={invite.email}
        isInvite
        tag={isWaiting ? "Invited" : "Invite expired"}
        status={describeInvite(world, invite)}
        actions={actionsForInvite(world, invite)}
      >
        <p>
          Invited by {invite.sentBy} on {describeTime(invite.sentAt)}. {isWaiting && <CopyLink to={invite.email} />}
        </p>
      </GuestRow>
    );
  }

  function personRow(person: Person): ReactNode {
    return (
      <GuestRow
        key={person.id}
        {...rowFor(person.id)}
        email={person.email}
        isInvite={false}
        tag={tagFor(person)}
        status={describePerson(world, person)}
        actions={actionsFor(me, person)}
      >
        <p>
          Joined {describeTime(person.joinedAt)} with {person.way}
          {person.invitedBy !== null && `, invited by ${person.invitedBy}`}. {count(person.fables, "Fable")} saved.
          {person.staysIn && " Stays signed in during an emergency."}
        </p>
      </GuestRow>
    );
  }

  return (
    <section>
      <h2 className={styles["heading"]}>
        {count(world.people.length, "account")}, {count(invites.length, "invite")}
      </h2>
      <ul className={styles["list"]}>
        {invites.map((invite) => inviteRow(invite))}
        {world.people.map((person) => personRow(person))}
      </ul>
    </section>
  );
}

function tagFor({ role, isBlocked }: Person): string | null {
  if (isBlocked) {
    return "Blocked";
  }
  return role === "member" ? null : ROLE_NAMES[role];
}
