import type { z } from "zod";

import type { ErrorReply, Refusal } from "../lib/api-replies.ts";
import { OWNER_HEADER } from "../lib/fable.ts";
import { hasText } from "../lib/has-text.ts";
import { currentSession } from "./auth.ts";
import { readCapped } from "./capped-body.ts";
import { ClaudeError } from "./claude-error.ts";
import type { Asker } from "./claude.ts";
import { isDevelopment } from "./env.ts";
import { UnreadableImageError } from "./image.ts";
import { noteSeen } from "./last-seen.ts";
import { MayNotAskError } from "./may-not-ask-error.ts";
import { TooManyPixelsError } from "./open-picture.ts";
import type { SignedInUser } from "./people.ts";
import { READING_PROBLEMS } from "./reading-problems.ts";

type Upload = { form: FormData; files: File[] };
type Allowance = { extraBytes?: number; pictures?: number };

const MAX_UPLOAD_BYTES = 20 * 1024 * 1024;
const FORM_OVERHEAD_BYTES = 10_000;
export const TOO_MUCH = "That's too much to save in one go.";
const TOO_BIG = "That picture is over 20 MB. Upload a smaller one.";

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

export function askerOf(request: Request): Asker {
  return {
    signal: request.signal,
    mayStillAsk: async () => !((await requireUser(request)) instanceof Response),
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

export async function readUpload(
  request: Request,
  field: string,
  { extraBytes = 0, pictures = 1 }: Allowance = {},
): Promise<Upload | Response> {
  const maxPictureBytes = MAX_UPLOAD_BYTES * pictures;
  const form = await readForm(request, maxPictureBytes + FORM_OVERHEAD_BYTES + extraBytes);
  if (form instanceof Response) {
    return form;
  }
  const files = form
    .getAll(field)
    .filter((entry) => entry instanceof File)
    .filter(({ size }) => size > 0);
  if (files.length === 0) {
    return fail(400, "Choose a floor plan to upload.");
  }
  if (files.reduce((sum, { size }) => sum + size, 0) > maxPictureBytes) {
    return fail(413, TOO_BIG);
  }
  return { form, files };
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

async function readForm(request: Request, maxBytes: number): Promise<FormData | Response> {
  try {
    return await readCapped(request, { maxBytes, refusal: fail(413, TOO_BIG) }, async (body) => body.formData());
  } catch {
    return fail(400, "The upload didn't arrive in one piece. Try again.");
  }
}

export function explainFailure(request: Request, error: unknown): Response {
  if (request.signal.aborted) {
    return new Response(null, { status: 499 });
  }
  if (error instanceof UnreadableImageError) {
    return fail(415, error.message);
  }
  if (error instanceof TooManyPixelsError) {
    return fail(413, error.message);
  }
  if (error instanceof MayNotAskError) {
    return failSignedOut();
  }
  console.error(error);
  const { status, words } = READING_PROBLEMS[error instanceof ClaudeError ? error.problem : "failed"];
  return fail(status, isDevelopment() ? `${words} The terminal has the details.` : words);
}
