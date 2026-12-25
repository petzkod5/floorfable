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
});

export const auditPartSchema = z.object({ entries: z.array(auditEntrySchema), older: z.string().nullable() });

export type AuditGroup = z.infer<typeof auditGroupSchema>;
export type AuditEntry = z.infer<typeof auditEntrySchema>;
export type AuditPart = z.infer<typeof auditPartSchema>;
export type AuditAction = keyof typeof ACTIONS;
type Values = Record<"about" | "before" | "after", string>;
type ActionWords = { group: AuditGroup; describe: (values: Values) => string };

const ACTIONS = {
  "changed-new-accounts": {
    group: "access",
    describe: ({ before, after }) => `changed new accounts from ${nameSetting(before)} to ${nameSetting(after)}`,
  },
  "sent-invite": { group: "invites", describe: ({ about }) => `sent an invite to ${about}` },
  "sent-invite-again": { group: "invites", describe: ({ about }) => `sent a new invite to ${about}` },
  "cancelled-invite": { group: "invites", describe: ({ about }) => `cancelled the invite to ${about}` },
  "copied-invite-link": { group: "invites", describe: ({ about }) => `copied the invite link of ${about}` },
  "made-admin": { group: "people", describe: ({ about }) => `made ${about} an admin` },
  "removed-admin": { group: "people", describe: ({ about }) => `removed ${about} as admin` },
  blocked: { group: "people", describe: ({ about }) => `blocked ${about}` },
  unblocked: { group: "people", describe: ({ about }) => `unblocked ${about}` },
  deleted: { group: "people", describe: ({ about }) => `deleted the account of ${about}` },
} satisfies Record<string, ActionWords>;

const knownActions = new Map<string, ActionWords>(Object.entries(ACTIONS));

export function actionsIn(group: AuditGroup): string[] {
  return [...knownActions].filter(([, action]) => action.group === group).map(([name]) => name);
}

export function describeEntry({ action, about, before, after }: AuditEntry): string {
  const values = { about: about ?? "", before: before ?? "", after: after ?? "" };
  return knownActions.get(action)?.describe(values) ?? `${action.replaceAll("-", " ")} ${values.about}`.trim();
}

function nameSetting(value: string): string {
  const { data } = newAccountsSchema.safeParse(value);
  return data ? NEW_ACCOUNTS_NAMES[data] : value;
}
