import { z } from "zod";

export const newAccountsSchema = z.enum(["open", "invited", "closed"]);
export const joinRefusalSchema = z.enum(["INVITE_ONLY", "CLOSED"]);

export type NewAccounts = z.infer<typeof newAccountsSchema>;
export type AccessSettings = { newAccounts: NewAccounts };
export type Role = "super" | "user";
export type Person = { email: string; isConfirmed: boolean };
export type Newcomer = { isSuperAdmin: boolean };
export type JoinRefusal = z.infer<typeof joinRefusalSchema>;
export type SignInRefusal = "UNCONFIRMED";
export type Answer<Refusal extends string> = "yes" | Refusal;

export const STRANGER: Newcomer = { isSuperAdmin: false };

export function answerJoin({ newAccounts }: AccessSettings, { isSuperAdmin }: Newcomer): Answer<JoinRefusal> {
  if (isSuperAdmin || newAccounts === "open") {
    return "yes";
  }
  return newAccounts === "closed" ? "CLOSED" : "INVITE_ONLY";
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
