import { APIError } from "better-auth/api";

import { explainAuthFailure } from "../lib/auth-messages.ts";

type Status = "BAD_REQUEST" | "FORBIDDEN" | "SERVICE_UNAVAILABLE" | "TOO_MANY_REQUESTS" | "UNAUTHORIZED";

export function backToSignIn(code: string): APIError {
  return new APIError("FOUND", undefined, { location: `/login?error=${code}` });
}

export function authRefusal(status: Status, code: string): APIError {
  return new APIError(status, { code, message: explainAuthFailure({ code }) });
}
