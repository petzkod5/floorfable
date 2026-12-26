import { z } from "zod";

import { MAX_PASSWORD, MIN_PASSWORD } from "../lib/auth-messages.ts";
import { MAX_RETURN_ADDRESS } from "../lib/redirect.ts";
import { SIGN_IN_SERVICES } from "../lib/sign-in-button.ts";
import { authRefusal } from "./auth-refusal.ts";

const UNEXPECTED = "UNEXPECTED_REQUEST";
const MAX_EMAIL = 254;
const MAX_TOKEN = 100;
export const MAX_NAME = MAX_EMAIL;
export const MAX_PICTURE_ADDRESS = 2000;

const email = z.email("INVALID_EMAIL").max(MAX_EMAIL, "INVALID_EMAIL");
const name = z.string(UNEXPECTED).max(MAX_NAME, UNEXPECTED);
const password = z.string("INVALID_PASSWORD").max(MAX_PASSWORD, "PASSWORD_TOO_LONG");
const newPassword = password.min(MIN_PASSWORD, "PASSWORD_TOO_SHORT");
const provider = z.enum(SIGN_IN_SERVICES, UNEXPECTED);
const returnAddress = z.string(UNEXPECTED).max(MAX_RETURN_ADDRESS, UNEXPECTED).optional();
const resetPage = z.literal("/reset-password", UNEXPECTED);
const token = z.string("INVALID_TOKEN").min(1, "INVALID_TOKEN").max(MAX_TOKEN, "INVALID_TOKEN");

const BODIES = new Map<string, z.ZodType>([
  ["/sign-in/email", onlyThese({ email, password, callbackURL: returnAddress })],
  ["/sign-in/social", onlyThese({ provider, callbackURL: returnAddress, errorCallbackURL: returnAddress })],
  ["/sign-up/email", onlyThese({ email, password: newPassword, name, callbackURL: returnAddress })],
  ["/send-verification-email", onlyThese({ email, callbackURL: returnAddress })],
  ["/request-password-reset", onlyThese({ email, redirectTo: resetPage })],
  ["/reset-password", onlyThese({ newPassword, token })],
  ["/sign-out", onlyThese({}).optional()],
]);

export function refuseUnexpected(path: string, body: unknown): void {
  const problem = BODIES.get(path)?.safeParse(body).error?.issues[0];
  if (problem) {
    throw authRefusal("BAD_REQUEST", problem.message);
  }
}

function onlyThese(fields: z.ZodRawShape): z.ZodType {
  return z.strictObject(fields, UNEXPECTED);
}
