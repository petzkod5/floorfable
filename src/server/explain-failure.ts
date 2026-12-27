import { isDevelopment } from "./env.ts";
import { failPictureGone } from "./fable-replies.ts";
import { BrokenUploadError } from "./pass-on.ts";
import { PictureGoneError } from "./pictures.ts";
import { fail } from "./requests.ts";
import { StorageError } from "./storage.ts";

const NO_STORAGE = "Floorfable can't save or open plan pictures right now. Try again in a few minutes.";
const UNKNOWN = "Something went wrong with that plan picture. Try again in a few minutes.";

export function explainFailure(request: Request, error: unknown): Response {
  if (request.signal.aborted) {
    return new Response(null, { status: 499 });
  }
  if (error instanceof BrokenUploadError) {
    return fail(400, "The upload didn't arrive in one piece. Try again.");
  }
  if (error instanceof PictureGoneError) {
    return failPictureGone();
  }
  console.error(error);
  const [status, words] = error instanceof StorageError ? [503, NO_STORAGE] : [500, UNKNOWN];
  return fail(status, isDevelopment() ? `${words} The terminal has the details.` : words);
}
