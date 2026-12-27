import { z } from "zod";

export const newAccountsSchema = z.enum(["open", "invited", "closed"]);
export const accessSettingsSchema = z.object({ newAccounts: newAccountsSchema, isSignInOn: z.boolean() });
export const joinRefusalSchema = z.enum([
  "PAUSED",
  "INVITE_ONLY",
  "INVITE_EXPIRED",
  "INVITE_USED",
  "INVITE_REPLACED",
  "INVITE_CANCELLED",
  "CLOSED",
]);
export const roleSchema = z.enum(["super", "admin", "user"]);
export const inviteOutcomeSchema = z.enum(["used", "replaced", "cancelled"]);
export const inviteStateSchema = z.enum(["waiting", "expired", ...inviteOutcomeSchema.options]);
export const INVITE_LASTS_MS = 24 * 60 * 60_000;

export type NewAccounts = z.infer<typeof newAccountsSchema>;
export type AccessSettings = z.infer<typeof accessSettingsSchema>;
export type SignInSetting = Pick<AccessSettings, "isSignInOn">;
export type Role = z.infer<typeof roleSchema>;
export type Person = {
  email: string;
  isConfirmed: boolean;
  isAdmin: boolean;
  isBlocked: boolean;
  isException: boolean;
};
export type Account = Person & { id: string; role: Role };
export type Standing = Pick<Account, "isConfirmed" | "isBlocked" | "isException" | "role">;
export type InviteState = z.infer<typeof inviteStateSchema>;
type InviteStanding = { expiresAt: number; outcome: z.infer<typeof inviteOutcomeSchema> | null };
type SentInvite = { state: InviteState; hasAccount: boolean };
export type InviteRefusal = "has-account" | Exclude<InviteState, "waiting">;
type Newcomer = { isSuperAdmin: boolean; invite: InviteState | null };
export type JoinRefusal = z.infer<typeof joinRefusalSchema>;
export type SignInRefusal = "UNCONFIRMED" | "BLOCKED" | "PAUSED";
export type Answer<Refusal extends string> = "yes" | Refusal;

export const NEW_ACCOUNTS_NAMES: Record<NewAccounts, string> = {
  open: "Open",
  invited: "Invite only",
  closed: "Closed",
};

export const STRANGER: Newcomer = { isSuperAdmin: false, invite: null };

const RANKS: Record<Role, number> = { user: 0, admin: 1, super: 2 };

const INVITE_ANSWERS: Record<InviteState, Answer<JoinRefusal>> = {
  waiting: "yes",
  expired: "INVITE_EXPIRED",
  used: "INVITE_USED",
  replaced: "INVITE_REPLACED",
  cancelled: "INVITE_CANCELLED",
};

export function answerJoin(settings: AccessSettings, { isSuperAdmin, invite }: Newcomer): Answer<JoinRefusal> {
  if (isSuperAdmin) {
    return "yes";
  }
  if (!settings.isSignInOn) {
    return "PAUSED";
  }
  if (settings.newAccounts === "open") {
    return "yes";
  }
  if (!doInvitesWork(settings)) {
    return "CLOSED";
  }
  return invite === null ? "INVITE_ONLY" : INVITE_ANSWERS[invite];
}

export function doInvitesWork({ newAccounts, isSignInOn }: AccessSettings): boolean {
  return isSignInOn && newAccounts !== "closed";
}

export function stateOfInvite({ expiresAt, outcome }: InviteStanding, now: number): InviteState {
  return outcome ?? (now < expiresAt ? "waiting" : "expired");
}

export function hasLinkToCopy(state: InviteState): boolean {
  return state === "waiting";
}

export function answerSendAgain({ state, hasAccount }: SentInvite): Answer<InviteRefusal> {
  if (state === "used" || state === "replaced") {
    return state;
  }
  return hasAccount ? "has-account" : "yes";
}

export function answerCancel({ state }: SentInvite): Answer<InviteRefusal> {
  return state === "waiting" ? "yes" : state;
}

export function answerSignIn({ isSignInOn }: SignInSetting, person: Standing): Answer<SignInRefusal> {
  const { isConfirmed, isBlocked, isException, role } = person;
  if (!isConfirmed) {
    return "UNCONFIRMED";
  }
  if (isBlocked && role !== "super") {
    return "BLOCKED";
  }
  return isSignInOn || isException || role !== "user" ? "yes" : "PAUSED";
}

export function staysSignedIn(setting: SignInSetting, person: Standing): boolean {
  const isSpared = setting.isSignInOn || person.isException || person.role === "super";
  return isSpared && answerSignIn(setting, person) === "yes";
}

export function keepsSessions(setting: SignInSetting, before: Standing, after: Standing): boolean {
  return answerSignIn(setting, before) === "yes" && staysSignedIn(setting, after);
}

export function isAlwaysLeftOut(isMarked: boolean, role: Role): boolean {
  return isMarked && role !== "super";
}

export function isListed(email: string, superAdmins: string[]): boolean {
  return superAdmins.includes(email.toLowerCase());
}

export function roleOf(
  { email, isConfirmed, isAdmin }: Pick<Person, "email" | "isConfirmed" | "isAdmin">,
  superAdmins: string[],
): Role {
  if (!isConfirmed) {
    return "user";
  }
  if (isListed(email, superAdmins)) {
    return "super";
  }
  return isAdmin ? "admin" : "user";
}

export function mayOpenPanel(role: Role): boolean {
  return role !== "user";
}

export function mayChangeSettings(role: Role): boolean {
  return role === "super";
}

export function mayInvite(role: Role): boolean {
  return role !== "user";
}

export function mayManage(admin: Role, person: Role): boolean {
  return RANKS[admin] > RANKS[person];
}

export function mayChangeRole(admin: Role, person: Role): boolean {
  return admin === "super" && mayManage(admin, person);
}

export function mayChooseException(admin: Role, person: Role): boolean {
  return admin === "super" && mayManage(admin, person);
}

export function mayLeaveOut(admin: Role, person: Role): boolean {
  return admin === "super" && mayManage(admin, person);
}
