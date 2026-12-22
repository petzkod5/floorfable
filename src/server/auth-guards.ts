import { APIError, createAuthMiddleware } from "better-auth/api";
import { z } from "zod";

import { EMAIL_UNAVAILABLE, explainAuthFailure, LOCKED_OUT } from "../lib/auth-messages.ts";
import { canSendEmail } from "./email.ts";
import { forgetPasswordTries, startPasswordTry } from "./lockout.ts";

const SIGN_IN = "/sign-in/email";
const NEEDS_EMAIL = new Set(["/sign-up/email", "/request-password-reset", "/send-verification-email"]);
const RIGHT_PASSWORD_BUT_UNVERIFIED = "EMAIL_NOT_VERIFIED";
const bodySchema = z.object({ email: z.email() });

export const beforeAuth = createAuthMiddleware(async ({ path, body }) => {
  if (NEEDS_EMAIL.has(path) && !canSendEmail()) {
    throw new APIError("SERVICE_UNAVAILABLE", describe(EMAIL_UNAVAILABLE));
  }
  const email = path === SIGN_IN ? emailIn(body) : null;
  if (email !== null && !(await startPasswordTry(email))) {
    throw new APIError("TOO_MANY_REQUESTS", describe(LOCKED_OUT));
  }
});

export const afterAuth = createAuthMiddleware(async ({ path, body, context }) => {
  const email = path === SIGN_IN ? emailIn(body) : null;
  if (email !== null && knewThePassword(context.returned)) {
    await forgetPasswordTries(email);
  }
});

function knewThePassword(result: unknown): boolean {
  return !(result instanceof APIError) || result.body?.code === RIGHT_PASSWORD_BUT_UNVERIFIED;
}

function describe(code: string): { code: string; message: string } {
  return { code, message: explainAuthFailure({ code }) };
}

function emailIn(body: unknown): string | null {
  return bodySchema.safeParse(body).data?.email ?? null;
}
