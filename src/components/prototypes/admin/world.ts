export type Role = "super" | "admin" | "member";
export type NewAccounts = "open" | "invited" | "closed";
export type Person = {
  id: string;
  email: string;
  role: Role;
  way: string;
  isBlocked: boolean;
  staysIn: boolean;
  isSignedIn: boolean;
  fables: number;
  joinedAt: number;
  seenAt: number;
  invitedBy: string | null;
};
export type Invite = {
  id: string;
  email: string;
  sentBy: string;
  sentAt: number;
  expiresAt: number;
  end: "joined" | "cancelled" | null;
};
export type Topic = "Access" | "Invites" | "People";
export type AuditEntry = { id: string; at: number; by: string; topic: Topic; did: string; about: string | null };
export type World = {
  now: number;
  newAccounts: NewAccounts;
  isSignInOn: boolean;
  people: Person[];
  invites: Invite[];
  log: AuditEntry[];
};

export const HOUR = 60 * 60 * 1000;
export const INVITE_LASTS = 24 * HOUR;
const START = Date.UTC(2026, 11, 24, 21, 30);

function person(email: string, details: Partial<Person>): Person {
  return {
    id: email,
    email,
    role: "member",
    way: "Email",
    isBlocked: false,
    staysIn: false,
    isSignedIn: true,
    fables: 0,
    joinedAt: START - 200 * HOUR,
    seenAt: START - 3 * HOUR,
    invitedBy: "dylan@example.com",
    ...details,
  };
}

function invite(email: string, hoursAgo: number, details: Partial<Invite> = {}): Invite {
  const sentAt = START - hoursAgo * HOUR;
  return { id: email, email, sentBy: "dylan@example.com", sentAt, expiresAt: sentAt + INVITE_LASTS, end: null, ...details };
}

function entry(hoursAgo: number, topic: Topic, did: string, about: string | null): AuditEntry {
  return { id: `${hoursAgo}-${did}`, at: START - hoursAgo * HOUR, by: "dylan@example.com", topic, did, about };
}

export const FIRST_WORLD: World = {
  now: START,
  newAccounts: "invited",
  isSignInOn: true,
  people: [
    person("dylan@example.com", { role: "super", way: "GitHub", fables: 12, invitedBy: null, seenAt: START }),
    person("mara.lindqvist@example.com", { role: "admin", fables: 7, seenAt: START - 0.4 * HOUR }),
    person("priya@example.com", { way: "Apple", fables: 4, joinedAt: START - 96 * HOUR }),
    person("theo.okafor@example.com", { way: "GitHub", staysIn: true, fables: 9, seenAt: START - 26 * HOUR }),
    person("june@example.com", { fables: 1, joinedAt: START - 40 * HOUR, invitedBy: "mara.lindqvist@example.com" }),
    person("sam.whitlock.architecture@example.com", { isSignedIn: false, fables: 2, seenAt: START - 150 * HOUR }),
    person("tom@example.com", { isBlocked: true, isSignedIn: false, fables: 31, seenAt: START - 20 * HOUR }),
  ],
  invites: [
    invite("ines@example.com", 3),
    invite("rowan.b@example.com", 20, { sentBy: "mara.lindqvist@example.com" }),
    invite("casey@example.com", 52),
    invite("june@example.com", 41, { end: "joined", sentBy: "mara.lindqvist@example.com" }),
  ],
  log: [
    entry(3, "Invites", "sent an invite to ines@example.com", "ines@example.com"),
    entry(19, "People", "blocked tom@example.com", "tom@example.com"),
    entry(52, "Invites", "sent an invite to casey@example.com", "casey@example.com"),
    entry(70, "People", "let theo.okafor@example.com stay signed in during an emergency", "theo.okafor@example.com"),
    entry(168, "People", "made mara.lindqvist@example.com an admin", "mara.lindqvist@example.com"),
    entry(201, "Access", "changed new accounts from Open to Invite only", null),
  ],
};
