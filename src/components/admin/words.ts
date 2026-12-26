import { doInvitesWork } from "../../lib/access-rules.ts";
import type { AccessSettings, NewAccounts } from "../../lib/access-rules.ts";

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

export function whyInvitesFail(settings: AccessSettings): string | null {
  if (doInvitesWork(settings)) {
    return null;
  }
  return `Invites don't work while ${settings.isSignInOn ? "new accounts are closed" : "sign-in is off"}.`;
}
