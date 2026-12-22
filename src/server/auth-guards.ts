import { APIError, createAuthMiddleware, formCsrfMiddleware, isAPIError } from "better-auth/api";
import { z } from "zod";

import { EMAIL_UNAVAILABLE, explainAuthFailure, LOCKED_OUT, MAX_PASSWORD } from "../lib/auth-messages.ts";
import { canSendEmail } from "./email.ts";
import { forgetPasswordTries, startPasswordTry } from "./lockout.ts";

const SIGN_IN = "/sign-in/email";
const NEEDS_EMAIL = new Set(["/sign-up/email", "/request-password-reset", "/send-verification-email"]);
const RIGHT_PASSWORD_BUT_UNVERIFIED = "EMAIL_NOT_VERIFIED";
const triedSchema = z.object({ email: z.email(), password: z.string().max(MAX_PASSWORD) });

export const beforeAuth = createAuthMiddleware(async (call) => {
  const { path } = call;
  if (NEEDS_EMAIL.has(path) && !canSendEmail()) {
    throw new APIError("SERVICE_UNAVAILABLE", describe(EMAIL_UNAVAILABLE));
  }
  if (path !== SIGN_IN) {
    return;
  }
  await formCsrfMiddleware(call);
  const email = emailTried(call.body);
  if (email !== null && !(await startPasswordTry(email))) {
    throw new APIError("TOO_MANY_REQUESTS", describe(LOCKED_OUT));
  }
});

export const afterAuth = createAuthMiddleware(async ({ path, body, context }) => {
  const email = path === SIGN_IN ? emailTried(body) : null;
  const knewThePassword = Boolean(context.newSession) || isUnverified(context.returned);
  if (email !== null && knewThePassword) {
    await forgetPasswordTries(email);
  }
});

function isUnverified(result: unknown): boolean {
  return isAPIError(result) && result.body?.code === RIGHT_PASSWORD_BUT_UNVERIFIED;
}

function describe(code: string): { code: string; message: string } {
  return { code, message: explainAuthFailure({ code }) };
}

function emailTried(body: unknown): string | null {
  return triedSchema.safeParse(body).data?.email ?? null;
}
