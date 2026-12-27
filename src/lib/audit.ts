import { z } from "zod";

import { NEW_ACCOUNTS_NAMES, newAccountsSchema } from "./access-rules.ts";

export const auditGroupSchema = z.enum(["access", "invites", "people"]);

export const auditEntrySchema = z.object({
  id: z.number(),
  at: z.number(),
  admin: z.string(),
  action: z.string(),
  about: z.string().nullable(),
  before: z.string().nullable(),
  after: z.string().nullable(),
  signedOut: z.number().nullable(),
});

export const auditPartSchema = z.object({ entries: z.array(auditEntrySchema), older: z.string().nullable() });

export type AuditGroup = z.infer<typeof auditGroupSchema>;
export type AuditEntry = z.infer<typeof auditEntrySchema>;
export type AuditPart = z.infer<typeof auditPartSchema>;
export type AuditAction = keyof typeof ACTIONS;
type Values = Record<"about" | "before" | "after", string> & { signedOut: number };
type ActionWords = { group: AuditGroup; describe: (values: Values) => string };

const ACTIONS = {
  "changed-new-accounts": {
    group: "access",
    describe: ({ before, after }) => `changed new accounts from ${nameSetting(before)} to ${nameSetting(after)}`,
  },
  "turned-sign-in-off": {
    group: "access",
    describe: ({ signedOut }) => `turned sign-in off, which signed out ${countPeople(signedOut)}`,
  },
  "turned-sign-in-on": { group: "access", describe: () => "turned sign-in back on" },
  "sent-invite": { group: "invites", describe: ({ about }) => `sent an invite to ${about}` },
  "sent-invite-again": { group: "invites", describe: ({ about }) => `sent a new invite to ${about}` },
  "failed-to-email-invite": {
    group: "invites",
    describe: ({ about }) => `tried to email the invite to ${about}, but it couldn't be sent`,
  },
  "cancelled-invite": { group: "invites", describe: ({ about }) => `cancelled the invite to ${about}` },
  "copied-invite-link": { group: "invites", describe: ({ about }) => `copied the invite link of ${about}` },
  joined: {
    group: "people",
    describe: ({ before: invited, after: sentBy }) =>
      invited === "" ? "joined without an invite" : `joined with the invite to ${invited}, sent by ${sentBy}`,
  },
  "made-admin": { group: "people", describe: ({ about }) => `made ${about} an admin` },
  "removed-admin": { group: "people", describe: ({ about }) => `removed ${about} as admin` },
  "made-exception": {
    group: "people",
    describe: ({ about }) => `let ${about} stay signed in during an emergency`,
  },
  "removed-exception": {
    group: "people",
    describe: ({ about }) => `took ${about} off the emergency exceptions`,
  },
  "left-out": { group: "people", describe: ({ about }) => `left ${about} out of Usage` },
  "counted-again": { group: "people", describe: ({ about }) => `counted ${about} in Usage again` },
  blocked: { group: "people", describe: ({ about }) => `blocked ${about}` },
  unblocked: { group: "people", describe: ({ about }) => `unblocked ${about}` },
  deleted: { group: "people", describe: ({ about }) => `deleted the account of ${about}` },
} satisfies Record<string, ActionWords>;

const knownActions = new Map<string, ActionWords>(Object.entries(ACTIONS));

export function actionsIn(group: AuditGroup): string[] {
  return [...knownActions].filter(([, action]) => action.group === group).map(([name]) => name);
}

export function countPeople(amount: number): string {
  return amount === 1 ? "1 person" : `${amount} people`;
}

export function describeEntry({ action, about, before, after, signedOut }: AuditEntry): string {
  const values = { about: about ?? "", before: before ?? "", after: after ?? "", signedOut: signedOut ?? 0 };
  return knownActions.get(action)?.describe(values) ?? `${action.replaceAll("-", " ")} ${values.about}`.trim();
}

function nameSetting(value: string): string {
  const { data } = newAccountsSchema.safeParse(value);
  return data ? NEW_ACCOUNTS_NAMES[data] : value;
}
