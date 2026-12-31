import { z } from "zod";

import { MAX_PASSWORD, MIN_PASSWORD } from "../lib/auth-messages.ts";
import { hasNull } from "../lib/has-null.ts";
import { MAX_RETURN_ADDRESS } from "../lib/redirect.ts";
import { SIGN_IN_SERVICES } from "../lib/sign-in-button.ts";
import { refuseUnexpectedApp } from "./apps/app-bodies.ts";
import { authRefusal } from "./auth-refusal.ts";

export { APP_PATHS } from "./apps/app-bodies.ts";

type Call = { path: string; body?: unknown; query?: unknown };

const UNEXPECTED = "UNEXPECTED_REQUEST";
const MAX_EMAIL = 254;
const MAX_TOKEN = 100;
export const MAX_NAME = MAX_EMAIL;
export const MAX_PICTURE_ADDRESS = 2000;

export const emailSchema = z.email("INVALID_EMAIL").max(MAX_EMAIL, "INVALID_EMAIL");
const text = z.string(UNEXPECTED).refine((value) => value.isWellFormed() && !hasNull(value), UNEXPECTED);
const name = text.max(MAX_NAME, UNEXPECTED);
const password = z.string("INVALID_PASSWORD").max(MAX_PASSWORD, "PASSWORD_TOO_LONG");
const newPassword = password.min(MIN_PASSWORD, "PASSWORD_TOO_SHORT");
const provider = z.enum(SIGN_IN_SERVICES, UNEXPECTED);
const returnAddress = text.max(MAX_RETURN_ADDRESS, UNEXPECTED).optional();
const resetPage = z.literal("/reset-password", UNEXPECTED);
const token = z
  .string("INVALID_TOKEN")
  .min(1, "INVALID_TOKEN")
  .max(MAX_TOKEN, "INVALID_TOKEN")
  .refine((value) => !hasNull(value), "INVALID_TOKEN");

const nothing = onlyThese({}).optional();

const BODIES = new Map<string, z.ZodType>([
  ["/sign-in/email", onlyThese({ email: emailSchema, password, callbackURL: returnAddress })],
  ["/sign-in/social", onlyThese({ provider, callbackURL: returnAddress, errorCallbackURL: returnAddress })],
  ["/sign-up/email", onlyThese({ email: emailSchema, password: newPassword, name, callbackURL: returnAddress })],
  ["/send-verification-email", onlyThese({ email: emailSchema, callbackURL: returnAddress })],
  ["/request-password-reset", onlyThese({ email: emailSchema, redirectTo: resetPage })],
  ["/reset-password", onlyThese({ newPassword, token })],
  ["/sign-out", nothing],
]);

export function refuseUnexpected({ path, body, query }: Call): void {
  const expected = BODIES.get(path);
  if (!expected) {
    refuseUnexpectedApp({ path, body });
    return;
  }
  const { error } = z.object({ body: expected, query: nothing }).safeParse({ body, query });
  const [problem] = error?.issues ?? [];
  if (problem) {
    throw authRefusal("BAD_REQUEST", problem.message);
  }
}

function onlyThese(fields: z.ZodRawShape): z.ZodType {
  return z.strictObject(fields, UNEXPECTED);
}
