import { APIError, createAuthMiddleware, formCsrfMiddleware, isAPIError } from "better-auth/api";
import { z } from "zod";

import { EMAIL_UNAVAILABLE, explainAuthFailure, LOCKED_OUT, MAX_PASSWORD, MIN_PASSWORD } from "../lib/auth-messages.ts";
import { canSendEmail } from "./email.ts";
import { forgetPasswordTries, startPasswordTry } from "./lockout.ts";
import { endIfPasswordWasReplaced } from "./replaced-passwords.ts";

const SIGN_IN = "/sign-in/email";
const SIGN_UP = "/sign-up/email";
const NEEDS_EMAIL = new Set([SIGN_UP, "/request-password-reset", "/send-verification-email"]);
const RIGHT_PASSWORD_BUT_UNVERIFIED = "EMAIL_NOT_VERIFIED";
const triedSchema = z.object({ email: z.email(), password: z.string().max(MAX_PASSWORD) });
type PasswordTry = z.infer<typeof triedSchema>;

const newAccountSchema = z.object({
  email: z.email("INVALID_EMAIL"),
  password: z.string("INVALID_PASSWORD").min(MIN_PASSWORD, "PASSWORD_TOO_SHORT").max(MAX_PASSWORD, "PASSWORD_TOO_LONG"),
});

export const beforeAuth = createAuthMiddleware(async (call) => {
  const { path } = call;
  if (NEEDS_EMAIL.has(path) && !canSendEmail()) {
    throw new APIError("SERVICE_UNAVAILABLE", describe(EMAIL_UNAVAILABLE));
  }
  if (path === SIGN_UP) {
    refuseUnusable(call.body);
  }
  if (path !== SIGN_IN) {
    return;
  }
  await formCsrfMiddleware(call);
  const tried = findTry(call.body);
  if (tried && !(await startPasswordTry(tried.email))) {
    throw new APIError("TOO_MANY_REQUESTS", describe(LOCKED_OUT));
  }
});

export const afterAuth = createAuthMiddleware(async ({ path, body, context }) => {
  const tried = path === SIGN_IN ? findTry(body) : null;
  const { newSession, returned } = context;
  if (!tried || (!newSession && !isUnverified(returned))) {
    return;
  }
  const { password, email } = tried;
  if (newSession && (await endIfPasswordWasReplaced({ ...newSession.session, password }))) {
    throw new APIError("UNAUTHORIZED", describe("INVALID_EMAIL_OR_PASSWORD"));
  }
  await forgetPasswordTries(email);
});

function refuseUnusable(body: unknown): void {
  const problem = newAccountSchema.safeParse(body).error?.issues[0];
  if (problem) {
    throw new APIError("BAD_REQUEST", describe(problem.message));
  }
}

function isUnverified(result: unknown): boolean {
  return isAPIError(result) && result.body?.code === RIGHT_PASSWORD_BUT_UNVERIFIED;
}

function describe(code: string): { code: string; message: string } {
  return { code, message: explainAuthFailure({ code }) };
}

function findTry(body: unknown): PasswordTry | null {
  return triedSchema.safeParse(body).data ?? null;
}
