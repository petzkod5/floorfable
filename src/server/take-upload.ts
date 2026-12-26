import type { UploadReply } from "../lib/api-replies.ts";
import { BUSY } from "../lib/auth-messages.ts";
import { explainFailure } from "./explain-failure.ts";
import { failBusy } from "./fable-replies.ts";
import { passOn } from "./pass-on.ts";
import type { SignedInUser } from "./people.ts";
import { deletePicture, noteStored, reserveUpload } from "./pictures.ts";
import { fail, failSignedOut } from "./requests.ts";
import type { NoRoom } from "./storage-limit.ts";
import { storeFile } from "./storage.ts";

type Refused = Extract<Awaited<ReturnType<typeof reserveUpload>>, string>;

const MOST_BYTES = 20 * 1024 * 1024;
const NOT_LOOKED_AT = "application/octet-stream";
const EMPTY = "That file is empty. Choose another one.";
const NO_ROOM: Record<NoRoom, string> = {
  "full-of-fables":
    "Your Fables leave too little of your 1 GB for another plan. Delete one you don't need, and then upload it again.",
  "full-of-uploads":
    "Plans you uploaded but haven't read take up too much room. They're deleted after a day, so try again tomorrow.",
  "full-of-leftovers":
    "Plans you uploaded lately but no longer use take up too much room. They're deleted after a week, so try again in a few days.",
};

export async function takeUpload(user: SignedInUser, request: Request): Promise<Response> {
  const { body, headers } = request;
  const size = Number(headers.get("content-length") ?? Number.NaN);
  const problem = findProblem(size);
  if (problem || !body) {
    return problem ?? fail(400, EMPTY);
  }
  const upload = await reserveUpload(user, size);
  if (typeof upload === "string") {
    return refuse(upload);
  }
  try {
    await passOn(body, size, async (content, signal) =>
      storeFile(upload.key, { content, size, type: NOT_LOOKED_AT }, signal),
    );
    await noteStored(upload.id);
    return Response.json({ id: upload.id } satisfies UploadReply, { status: 201 });
  } catch (error) {
    await deletePicture(upload.id);
    return explainFailure(request, error);
  }
}

function findProblem(size: number): Response | null {
  if (!Number.isSafeInteger(size)) {
    return fail(411, "An upload has to say how large it is.");
  }
  if (size > MOST_BYTES) {
    return fail(413, "That picture is over 20 MB. Upload a smaller one.");
  }
  return size > 0 ? null : fail(400, EMPTY);
}

function refuse(why: Refused): Response {
  if (why === "signed-out") {
    return failSignedOut();
  }
  if (why === BUSY) {
    return failBusy();
  }
  return fail(409, NO_ROOM[why]);
}
