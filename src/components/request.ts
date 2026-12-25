import { errorReplySchema } from "../lib/api-replies.ts";
import { AppError } from "./app-error.ts";
import { RefusedError } from "./refused-error.ts";
import { SignedOutError } from "./signed-out-error.ts";

type Reply = { status: number; ok: boolean; content: unknown };

const TOO_LARGE = 413;

export async function request(url: string, init: RequestInit): Promise<unknown> {
  const { status, ok, content } = await send(url, init);
  if (ok) {
    return content;
  }
  const { error, reason } = errorReplySchema.parse(content);
  throw status === 401 ? new SignedOutError(error) : new RefusedError(error, { status, reason });
}

async function send(url: string, init: RequestInit): Promise<Reply> {
  try {
    const response = await fetch(url, init);
    if (response.status === TOO_LARGE) {
      return { status: TOO_LARGE, ok: false, content: await explainTooLarge(response) };
    }
    const content: unknown = response.status === 204 ? null : await response.json();
    return { status: response.status, ok: response.ok, content };
  } catch (error) {
    throw new AppError("Couldn't reach the app. Check that it's still running, then try again.", { cause: error });
  }
}

async function explainTooLarge(response: Response): Promise<unknown> {
  const text = await response.text();
  try {
    return errorReplySchema.parse(JSON.parse(text));
  } catch {
    return { error: "That's more than the app takes in one go." };
  }
}
