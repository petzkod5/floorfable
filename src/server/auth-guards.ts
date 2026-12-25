import type { AuthContext } from "better-auth";
import { APIError, createAuthMiddleware, formCsrfMiddleware, isAPIError } from "better-auth/api";
import { z } from "zod";

import { BLOCKED, EMAIL_UNAVAILABLE, LOCKED_OUT, MAX_PASSWORD, MIN_PASSWORD, PAUSED } from "../lib/auth-messages.ts";
import { authRefusal } from "./auth-refusal.ts";
import { takeTurnAfterChanges } from "./db.ts";
import { canSendEmail } from "./email.ts";
import { confirmThroughPassword, prepareToChoosePassword, refuseStrangers } from "./join-guards.ts";
import { credentialFromSignIn, credentialFromSignUp, knownBrowser } from "./known-browser.ts";
import { forgetPasswordTries, startPasswordTry } from "./lockout.ts";
import { endIfPasswordWasReplaced } from "./replaced-passwords.ts";
import { sessionWhileLetIn } from "./sign-in-guard.ts";

const SIGN_IN = "/sign-in/email";
const SIGN_UP = "/sign-up/email";
const FORGOT_PASSWORD = "/request-password-reset";
const RESET_PASSWORD = "/reset-password";
const GET_SESSION = "/get-session";
const IN_USE = new Set([
  SIGN_IN,
  SIGN_UP,
  "/sign-in/social",
  "/callback/:id",
  "/sign-out",
  GET_SESSION,
  "/verify-email",
  "/send-verification-email",
  FORGOT_PASSWORD,
  "/reset-password/:token",
  RESET_PASSWORD,
]);
const NEEDS_EMAIL = new Set([SIGN_UP, FORGOT_PASSWORD, "/send-verification-email"]);
const PASSWORD_PATHS = new Set([SIGN_IN, SIGN_UP]);
const UNVERIFIED = "EMAIL_NOT_VERIFIED";
const ONLY_AFTER_RIGHT_PASSWORD = new Set([UNVERIFIED, BLOCKED, PAUSED]);
const triedSchema = z.object({ email: z.email(), password: z.string().max(MAX_PASSWORD) });
type PasswordTry = z.infer<typeof triedSchema>;
type Outcome = Pick<AuthContext, "newSession"> & { returned?: unknown };
type PasswordCall = {
  path: string;
  body?: unknown;
  context: Outcome & Pick<AuthContext, "baseURL">;
  setCookie: (name: string, value: string, options: ReturnType<typeof knownBrowser>["options"]) => unknown;
};

const newAccountSchema = z.object({
  email: z.email("INVALID_EMAIL"),
  password: z.string("INVALID_PASSWORD").min(MIN_PASSWORD, "PASSWORD_TOO_SHORT").max(MAX_PASSWORD, "PASSWORD_TOO_LONG"),
});

export const beforeAuth = createAuthMiddleware(async (call) => {
  const { path } = call;
  if (!IN_USE.has(path)) {
    throw new APIError("NOT_FOUND");
  }
  if (NEEDS_EMAIL.has(path) && !canSendEmail()) {
    throw authRefusal("SERVICE_UNAVAILABLE", EMAIL_UNAVAILABLE);
  }
  if (path === SIGN_UP) {
    await admitToSignUp(call.body, call.headers);
  }
  if (path === FORGOT_PASSWORD) {
    await prepareToChoosePassword(call.body, call.headers);
  }
  if (path === RESET_PASSWORD) {
    await confirmThroughPassword(call);
  }
  if (path === SIGN_IN) {
    await formCsrfMiddleware(call);
    await countTry(findTry(call.body));
  }
});

export const afterAuth = createAuthMiddleware(async (call) =>
  call.path === GET_SESSION ? sessionWhileLetIn(call.context.returned) : settlePassword(call),
);

async function settlePassword({ path, body, context, setCookie }: PasswordCall): Promise<void> {
  const tried = PASSWORD_PATHS.has(path) ? findTry(body) : null;
  if (!tried) {
    return;
  }
  if (path === SIGN_IN) {
    await settleTry(tried, context);
  }
  if (codeOf(context.returned) === UNVERIFIED || (path === SIGN_UP && !isAPIError(context.returned))) {
    const known = path === SIGN_UP ? await credentialFromSignUp(context.returned) : await credentialFromSignIn(tried);
    const { name, value, options } = knownBrowser(known, context.baseURL);
    setCookie(name, value, options);
  }
}

async function admitToSignUp(body: unknown, headers: Headers | undefined): Promise<void> {
  await refuseStrangers(headers);
  refuseUnusable(body);
  await takeTurnAfterChanges(async () => refuseStrangers(headers));
}

async function countTry(tried: PasswordTry | null): Promise<void> {
  if (tried && !(await startPasswordTry(tried.email))) {
    throw authRefusal("TOO_MANY_REQUESTS", LOCKED_OUT);
  }
}

async function settleTry({ email, password }: PasswordTry, { newSession, returned }: Outcome): Promise<void> {
  if (newSession && (await endIfPasswordWasReplaced({ ...newSession.session, password }))) {
    throw authRefusal("UNAUTHORIZED", "INVALID_EMAIL_OR_PASSWORD");
  }
  if (newSession || ONLY_AFTER_RIGHT_PASSWORD.has(codeOf(returned))) {
    await forgetPasswordTries(email);
  }
}

function refuseUnusable(body: unknown): void {
  const problem = newAccountSchema.safeParse(body).error?.issues[0];
  if (problem) {
    throw authRefusal("BAD_REQUEST", problem.message);
  }
}

function codeOf(result: unknown): string {
  return isAPIError(result) ? (result.body?.code ?? "") : "";
}

function findTry(body: unknown): PasswordTry | null {
  return triedSchema.safeParse(body).data ?? null;
}
