import type { z } from "zod";

import type { ErrorReply, Refusal } from "../lib/api-replies.ts";
import { OWNER_HEADER } from "../lib/fable.ts";
import { hasText } from "../lib/has-text.ts";
import { currentSession } from "./auth.ts";
import { readCapped } from "./capped-body.ts";
import { noteSeen } from "./last-seen.ts";
import type { SignedInUser } from "./people.ts";

export const TOO_MUCH = "That's too much to save in one go.";

export function fail(status: number, error: string, reason?: Refusal): Response {
  return Response.json({ error, reason } satisfies ErrorReply, { status });
}

export function failSignedOut(): Response {
  return fail(401, "Sign in to use your own floor plans and Fables.");
}

export async function requireUser(request: Request): Promise<SignedInUser | Response> {
  const signedIn = await currentSession(request.headers);
  if (!signedIn) {
    return failSignedOut();
  }
  const user = { ...signedIn.user, sessionId: signedIn.sessionId };
  noteSeen(user);
  const expected = request.headers.get(OWNER_HEADER) ?? user.id;
  return expected === user.id ? user : fail(401, "Someone else is signed in now. Sign in again to carry on.");
}

export async function requireUserOnThisSite(request: Request): Promise<SignedInUser | Response> {
  return isFromAnotherSite(request) ? fail(403, "Use Floorfable from its own page.") : requireUser(request);
}

export function userRoute<Rest extends unknown[]>(
  handle: (user: SignedInUser, request: Request, ...rest: Rest) => Promise<Response>,
): (request: Request, ...rest: Rest) => Promise<Response> {
  return async (request, ...rest) => {
    const isReading = request.method === "GET" || request.method === "HEAD";
    const user = await (isReading ? requireUser(request) : requireUserOnThisSite(request));
    return user instanceof Response ? user : handle(user, request, ...rest);
  };
}

export async function readJson<Output>(
  request: Request,
  schema: z.ZodType<Output>,
  maxBytes: number,
): Promise<Output | Response> {
  const text = await readCapped(request, { maxBytes, refusal: fail(413, TOO_MUCH) }, async (body) => body.text());
  if (text instanceof Response) {
    return text;
  }
  const parsed = schema.safeParse(parseJson(text));
  return parsed.success ? parsed.data : fail(400, parsed.error.issues[0]?.message ?? "That wasn't understood.");
}

export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export function isFromAnotherSite(request: Request): boolean {
  const site = request.headers.get("sec-fetch-site");
  if (hasText(site)) {
    return site !== "same-origin";
  }
  const origin = request.headers.get("origin");
  return hasText(origin) && hostOf(origin) !== (request.headers.get("host") ?? hostOf(request.url));
}

function hostOf(address: string): string | null {
  return URL.canParse(address) ? new URL(address).host : null;
}
