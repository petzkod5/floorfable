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

export function explainBackup(last: LastBackup | null): string {
  if (!last) {
    return "No backup was made yet. If this server is lost, so is everything on it.";
  }
  return last.isTooOld
    ? "That's more than 36 hours ago. The log of the last backup says what went wrong."
    : "The next one is due within a day.";
}

export function warnAboutBackup(reply: LastBackupReply | null): string {
  if (reply === null || reply.last?.isTooOld === false) {
    return "";
  }
  return reply.last ? " · Backup too old" : " · No backup";
}

export function whyInvitesFail(settings: AccessSettings): string | null {
  if (doInvitesWork(settings)) {
    return null;
  }
  return `Invites don't work while ${settings.isSignInOn ? "new accounts are closed" : "sign-in is off"}.`;
}
