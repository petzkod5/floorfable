import type { NewAccounts } from "../../lib/access-rules.ts";

export const NEW_ACCOUNTS_CHOICES = ["open", "invited", "closed"] as const;

export const NEW_ACCOUNTS_MEANINGS: Record<NewAccounts, string> = {
  open: "Anyone can create an account.",
  invited: "New people need an invite from an admin.",
  closed: "Nobody new can join, even with an invite.",
};
