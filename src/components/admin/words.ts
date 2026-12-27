import { doInvitesWork } from "../../lib/access-rules.ts";
import type { AccessSettings, NewAccounts } from "../../lib/access-rules.ts";
import type { LastBackup, LastBackupReply } from "../../lib/last-backup.ts";

export const NEW_ACCOUNTS_CHOICES = ["open", "invited", "closed"] as const;

export const NEW_ACCOUNTS_MEANINGS: Record<NewAccounts, string> = {
  open: "Anyone can create an account.",
  invited: "New people need an invite from an admin.",
  closed: "Nobody new can join, even with an invite.",
};

export function nameSignIn(isSignInOn: boolean): string {
  return isSignInOn ? "On" : "Off";
}

export function describeSettings(settings: AccessSettings | null): string {
  if (!settings) {
    return "Not certain which settings are saved";
  }
  const { newAccounts, isSignInOn } = settings;
  const joining = newAccounts === "invited" ? "Invite only" : `New accounts ${newAccounts}`;
  return `${joining} · Sign-in ${nameSignIn(isSignInOn).toLowerCase()}`;
}

export function explainSignIn(isSignInOn: boolean): string {
  return isSignInOn
    ? "People can sign in as usual."
    : "Only admins and people with an emergency exception can sign in, and nobody new can join.";
}

const BACKUP_PROBLEMS: Record<NonNullable<LastBackup["problem"]>, { warning: string; explanation: string }> = {
  "too-old": {
    warning: "Backup too old",
    explanation: "That's more than 36 hours ago. The log of the last backup says what went wrong.",
  },
  "in-the-future": {
    warning: "Backup from the future",
    explanation: "That's in the future, so a clock was wrong. Check the server's clock, then make a new backup.",
  },
};

export function explainBackup(last: LastBackup | null): string {
  if (!last) {
    return "No backup was made yet. If this server is lost, so is everything on it.";
  }
  return last.problem ? BACKUP_PROBLEMS[last.problem].explanation : "The next one is due within a day.";
}

export function warnAboutBackup(reply: LastBackupReply | null): string {
  if (reply === null || reply.last?.problem === null) {
    return "";
  }
  return reply.last?.problem ? ` · ${BACKUP_PROBLEMS[reply.last.problem].warning}` : " · No backup";
}

export function whyInvitesFail(settings: AccessSettings): string | null {
  if (doInvitesWork(settings)) {
    return null;
  }
  return `Invites don't work while ${settings.isSignInOn ? "new accounts are closed" : "sign-in is off"}.`;
}
