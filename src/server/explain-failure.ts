import { ClaudeError } from "./claude-error.ts";
import { isDevelopment } from "./env.ts";
import { failPictureGone } from "./fable-replies.ts";
import { UnreadableImageError } from "./image.ts";
import { MayNotAskError } from "./may-not-ask-error.ts";
import { TooManyPixelsError } from "./open-picture.ts";
import { BrokenUploadError } from "./pass-on.ts";
import { PictureGoneError } from "./pictures.ts";
import { READING_PROBLEMS } from "./reading-problems.ts";
import { fail, failSignedOut } from "./requests.ts";
import { StorageError } from "./storage.ts";

const NO_STORAGE = "Floorfable can't save or open plan pictures right now. Try again in a few minutes.";

export function explainFailure(request: Request, error: unknown): Response {
  if (request.signal.aborted) {
    return new Response(null, { status: 499 });
  }
  const expected = explainExpected(error);
  if (expected) {
    return expected;
  }
  console.error(error);
  if (error instanceof StorageError) {
    return fail(503, NO_STORAGE);
  }
  const { status, words } = READING_PROBLEMS[error instanceof ClaudeError ? error.problem : "failed"];
  return fail(status, isDevelopment() ? `${words} The terminal has the details.` : words);
}

function explainExpected(error: unknown): Response | null {
  if (error instanceof UnreadableImageError) {
    return fail(415, error.message);
  }
  if (error instanceof TooManyPixelsError) {
    return fail(413, error.message);
  }
  if (error instanceof BrokenUploadError) {
    return fail(400, "The upload didn't arrive in one piece. Try again.");
  }
  if (error instanceof PictureGoneError) {
    return failPictureGone();
  }
  return error instanceof MayNotAskError ? failSignedOut() : null;
}
