import { BUSY, explainAuthFailure } from "../lib/auth-messages.ts";
import { NO_ROOM } from "../lib/fable.ts";
import { fail, failSignedOut } from "./requests.ts";
import type { SaveResult } from "./save-fable.ts";

const NO_PICTURE =
  "The plan picture of a floor isn't there any more. Upload that plan again, or undo until the floor is gone.";
const CHANGED_ELSEWHERE = "This Fable was changed in another tab or on another device.";

export function failGone(): Response {
  return fail(404, "That Fable isn't saved any more.", "gone");
}

export function failPictureGone(): Response {
  return fail(404, "That plan picture isn't there any more. Upload the plan again.");
}

export function failFull(): Response {
  return fail(409, NO_ROOM, "full");
}

export function failBusy(): Response {
  return fail(503, explainAuthFailure({ code: BUSY }));
}

export function replyToSave(result: SaveResult, status = 200): Response {
  if (typeof result === "object") {
    return Response.json(result, { status });
  }
  if (result === "gone") {
    return failGone();
  }
  if (result === "signed-out") {
    return failSignedOut();
  }
  if (result === "full") {
    return failFull();
  }
  if (result === BUSY) {
    return failBusy();
  }
  if (result === "no-picture") {
    return fail(409, NO_PICTURE);
  }
  return result === "outdated"
    ? fail(409, CHANGED_ELSEWHERE, "outdated")
    : fail(400, "That floor isn't in this Fable.");
}
