import { z } from "zod";

export const newAccountsSchema = z.enum(["open", "invited", "closed"]);
export const joinRefusalSchema = z.enum(["INVITE_ONLY", "INVITE_EXPIRED", "INVITE_USED", "INVITE_REPLACED", "CLOSED"]);
export const inviteOutcomeSchema = z.enum(["used", "replaced"]);
export const inviteStateSchema = z.enum(["waiting", "expired", ...inviteOutcomeSchema.options]);
export const INVITE_LASTS_MS = 24 * 60 * 60_000;

export type NewAccounts = z.infer<typeof newAccountsSchema>;
export type AccessSettings = { newAccounts: NewAccounts };
export type Role = "super" | "user";
export type Person = { email: string; isConfirmed: boolean };
export type InviteState = z.infer<typeof inviteStateSchema>;
export type InviteStanding = { expiresAt: number; outcome: z.infer<typeof inviteOutcomeSchema> | null };
export type Newcomer = { isSuperAdmin: boolean; invite: InviteState | null };
export type JoinRefusal = z.infer<typeof joinRefusalSchema>;
export type SignInRefusal = "UNCONFIRMED";
export type Answer<Refusal extends string> = "yes" | Refusal;

export const NEW_ACCOUNTS_NAMES: Record<NewAccounts, string> = {
  open: "Open",
  invited: "Invite only",
  closed: "Closed",
};

export const STRANGER: Newcomer = { isSuperAdmin: false, invite: null };

const INVITE_ANSWERS: Record<InviteState, Answer<JoinRefusal>> = {
  waiting: "yes",
  expired: "INVITE_EXPIRED",
  used: "INVITE_USED",
  replaced: "INVITE_REPLACED",
};

export function answerJoin(settings: AccessSettings, { isSuperAdmin, invite }: Newcomer): Answer<JoinRefusal> {
  if (isSuperAdmin || settings.newAccounts === "open") {
    return "yes";
  }
  if (!doInvitesWork(settings)) {
    return "CLOSED";
  }
  return invite === null ? "INVITE_ONLY" : INVITE_ANSWERS[invite];
}

export function doInvitesWork({ newAccounts }: AccessSettings): boolean {
  return newAccounts !== "closed";
}

export function stateOfInvite({ expiresAt, outcome }: InviteStanding, now: number): InviteState {
  return outcome ?? (now < expiresAt ? "waiting" : "expired");
}

export function hasLinkToCopy(state: InviteState): boolean {
  return state === "waiting";
}

export function answerSignIn({ isConfirmed }: Person): Answer<SignInRefusal> {
  return isConfirmed ? "yes" : "UNCONFIRMED";
}

export function isListed(email: string, superAdmins: string[]): boolean {
  return superAdmins.includes(email.toLowerCase());
}

export function roleOf({ email, isConfirmed }: Person, superAdmins: string[]): Role {
  return isConfirmed && isListed(email, superAdmins) ? "super" : "user";
}

export function mayOpenPanel(role: Role): boolean {
  return role === "super";
}

export function mayChangeSettings(role: Role): boolean {
  return role === "super";
}

export function mayInvite(role: Role): boolean {
  return role === "super";
}
