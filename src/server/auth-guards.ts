import type { AuthContext } from "better-auth";
import { APIError, createAuthMiddleware, formCsrfMiddleware, isAPIError } from "better-auth/api";
import { z } from "zod";

import { BLOCKED, BUSY, EMAIL_UNAVAILABLE, LOCKED_OUT, MAX_PASSWORD, PAUSED } from "../lib/auth-messages.ts";
import { SIGN_IN_SERVICES } from "../lib/sign-in-button.ts";
import { APP_PATHS, refuseUnexpected } from "./auth-bodies.ts";
import { authRefusal } from "./auth-refusal.ts";
import { canSendEmail } from "./email.ts";
import { admitToSignUp, confirmThroughPassword, prepareToChoosePassword } from "./join-guards.ts";
import { credentialFromSignIn, credentialFromSignUp, knownBrowser } from "./known-browser.ts";
import { forgetPasswordTries, startPasswordTry, takeBackPasswordTry } from "./lockout.ts";
import { endIfPasswordWasReplaced } from "./replaced-passwords.ts";
import { sessionWhileLetIn } from "./sign-in-guard.ts";

const SIGN_IN = "/sign-in/email";
const SIGN_UP = "/sign-up/email";
const FORGOT_PASSWORD = "/request-password-reset";
const RESET_PASSWORD = "/reset-password";
const GET_SESSION = "/get-session";
const SIGN_OUT = "/sign-out";
const IN_USE = new Set([
  SIGN_IN,
  SIGN_UP,
  "/sign-in/social",
  "/callback/:id",
  SIGN_OUT,
  GET_SESSION,
  "/verify-email",
  "/send-verification-email",
  FORGOT_PASSWORD,
  "/reset-password/:token",
  RESET_PASSWORD,
  ...APP_PATHS,
]);
const SERVICE = `(?:${SIGN_IN_SERVICES.join("|")})`;
const ADDRESSES_IN_USE = [...IN_USE].map(
  (path) => new RegExp(`^/api/auth${path.replace(":id", SERVICE).replace(":token", "[^/]+")}$`, "u"),
);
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

export function isInUse(pathname: string): boolean {
  return ADDRESSES_IN_USE.some((address) => address.test(pathname));
}

export const beforeAuth = createAuthMiddleware(async (call) => {
  const { path } = call;
  if (!IN_USE.has(path)) {
    throw new APIError("NOT_FOUND");
  }
  if (NEEDS_EMAIL.has(path) && !canSendEmail()) {
    throw authRefusal("SERVICE_UNAVAILABLE", EMAIL_UNAVAILABLE);
  }
  refuseUnexpected(call);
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

export const afterAuth = createAuthMiddleware(async (call) => {
  if (call.path === SIGN_OUT) {
    call.setHeader("clear-site-data", '"cache"');
  }
  return call.path === GET_SESSION ? sessionWhileLetIn(call.context.returned) : settlePassword(call);
});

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
  if (codeOf(returned) === BUSY) {
    await takeBackPasswordTry(email);
  }
}

function codeOf(result: unknown): string {
  return isAPIError(result) ? (result.body?.code ?? "") : "";
}

function findTry(body: unknown): PasswordTry | null {
  return triedSchema.safeParse(body).data ?? null;
}
