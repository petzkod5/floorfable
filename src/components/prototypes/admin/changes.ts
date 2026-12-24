import { mayManage, mayRunAccess, refuseInvite, staysThrough } from "./rules.ts";
import { HOUR, INVITE_LASTS } from "./world.ts";
import type { AuditEntry, Invite, NewAccounts, Person, World } from "./world.ts";
import { ACCOUNT_CHOICES } from "./words.ts";

export type Change = (world: World, me: Person) => World;

export function setNewAccounts(newAccounts: NewAccounts): Change {
  return (world, me) => {
    if (!mayRunAccess(me) || newAccounts === world.newAccounts) {
      return world;
    }
    const did = `changed new accounts from ${ACCOUNT_CHOICES[world.newAccounts]} to ${ACCOUNT_CHOICES[newAccounts]}`;
    return record({ ...world, newAccounts }, me, { topic: "Access", did, about: null });
  };
}

export function turnSignInOff(): Change {
  return (world, me) => {
    if (!mayRunAccess(me)) {
      return world;
    }
    const leaving = world.people.filter((person) => person.isSignedIn && !staysThrough(person)).length;
    const people = world.people.map((person) => ({
      ...person,
      isSignedIn: person.isSignedIn && staysThrough(person),
    }));
    const did = `turned sign-in off, which signed out ${leaving} ${leaving === 1 ? "person" : "people"}`;
    return record({ ...world, people, isSignInOn: false }, me, { topic: "Access", did, about: null });
  };
}

export function turnSignInOn(): Change {
  return (world, me) =>
    mayRunAccess(me)
      ? record({ ...world, isSignInOn: true }, me, { topic: "Access", did: "turned sign-in back on", about: null })
      : world;
}

export function sendInvite(email: string): Change {
  return (world, me) => {
    if (refuseInvite(world, email) !== null) {
      return world;
    }
    const wasInvited = world.invites.some((invite) => invite.email === email);
    const invite: Invite = {
      id: email,
      email,
      sentBy: me.email,
      sentAt: world.now,
      expiresAt: world.now + INVITE_LASTS,
      end: null,
    };
    const invites = [invite, ...world.invites.filter((other) => other.email !== email)];
    const did = wasInvited ? `sent ${email} a new invite, which ended the old one` : `sent an invite to ${email}`;
    return record({ ...world, invites }, me, { topic: "Invites", did, about: email });
  };
}

export function cancelInvite({ id, email }: Invite): Change {
  return (world, me) => {
    const invites = world.invites.map((invite) =>
      invite.id === id ? { ...invite, end: "cancelled" as const } : invite,
    );
    return record({ ...world, invites }, me, { topic: "Invites", did: `cancelled the invite to ${email}`, about: email });
  };
}

export function setBlocked(person: Person, isBlocked: boolean): Change {
  const did = `${isBlocked ? "blocked" : "unblocked"} ${person.email}`;
  return changePerson(person, did, isBlocked ? { isBlocked, isSignedIn: false } : { isBlocked });
}

export function setAdmin(person: Person, isAdmin: boolean): Change {
  const did = isAdmin ? `made ${person.email} an admin` : `made ${person.email} an ordinary user again`;
  return changePerson(person, did, { role: isAdmin ? "admin" : "member" });
}

export function setStaysIn(person: Person, staysIn: boolean): Change {
  const did = staysIn
    ? `let ${person.email} stay signed in during an emergency`
    : `took ${person.email} off the emergency exceptions`;
  return changePerson(person, did, { staysIn });
}

export function deletePerson(person: Person): Change {
  return (world, me) => {
    if (!mayManage(me, person)) {
      return world;
    }
    const people = world.people.filter(({ id }) => id !== person.id);
    const did = `deleted ${person.email} and their ${person.fables} Fables`;
    return record({ ...world, people }, me, { topic: "People", did, about: person.email });
  };
}

export function waitHours(hours: number): Change {
  return (world) => ({ ...world, now: world.now + hours * HOUR });
}

function changePerson(person: Person, did: string, changed: Partial<Person>): Change {
  return (world, me) => {
    if (!mayManage(me, person)) {
      return world;
    }
    const people = world.people.map((other) => (other.id === person.id ? { ...other, ...changed } : other));
    return record({ ...world, people }, me, { topic: "People", did, about: person.email });
  };
}

function record(world: World, me: Person, happened: Pick<AuditEntry, "topic" | "did" | "about">): World {
  const entry = { id: `new-${world.log.length}`, at: world.now, by: me.email, ...happened };
  return { ...world, log: [entry, ...world.log] };
}

export function join(email: string, invite: Invite | null): Change {
  return (world) => ({
    ...world,
    invites: world.invites.map((other) => (other.id === invite?.id ? { ...other, end: "joined" as const } : other)),
    people: [
      ...world.people,
      {
        id: email,
        email,
        role: "member",
        way: "Email",
        isBlocked: false,
        staysIn: false,
        isSignedIn: true,
        fables: 0,
        joinedAt: world.now,
        seenAt: world.now,
        invitedBy: invite?.sentBy ?? null,
      },
    ],
  });
}

export function signIn(person: Person): Change {
  return (world) => ({
    ...world,
    people: world.people.map((other) =>
      other.id === person.id ? { ...other, isSignedIn: true, seenAt: world.now } : other,
    ),
  });
}
