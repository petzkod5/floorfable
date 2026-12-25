import type { NewAccounts } from "../../lib/access-rules.ts";

type Words = { label: string; meaning: string; strangers: string };

export const NEW_ACCOUNTS_CHOICES = ["open", "invited", "closed"] as const;

export const NEW_ACCOUNTS: Record<NewAccounts, Words> = {
  open: {
    label: "Open",
    meaning: "Anyone can create an account.",
    strangers: "Can create an account",
  },
  invited: {
    label: "Invite only",
    meaning: "New people need an invite from an admin.",
    strangers: "Can't join, and read that Floorfable is invite-only",
  },
  closed: {
    label: "Closed",
    meaning: "Nobody new can join, even with an invite.",
    strangers: "Can't join, and read that Floorfable isn't taking new accounts",
  },
};
