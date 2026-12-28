import { errorReplySchema } from "../lib/api-replies.ts";
import { NoAnswerError } from "./no-answer-error.ts";
import { RefusedError } from "./refused-error.ts";
import { SignedOutError } from "./signed-out-error.ts";

type Reply = { status: number; ok: boolean; content: unknown };

const TOO_LARGE = 413;

export async function request(url: string, init: RequestInit): Promise<unknown> {
  const { status, ok, content } = await send(url, init);
  if (ok) {
    return content;
  }
  throw refusal(status, content);
}

export async function requestFile(url: string, init: RequestInit): Promise<Blob> {
  const { status, ok, content } = await send(url, init, async (response) => response.blob());
  if (ok && content instanceof Blob) {
    return content;
  }
  throw refusal(status, content);
}

function refusal(status: number, content: unknown): SignedOutError | RefusedError {
  const { error, reason } = errorReplySchema.parse(content);
  return status === 401 ? new SignedOutError(error) : new RefusedError(error, { status, reason });
}

async function send(url: string, init: RequestInit, read = readContent): Promise<Reply> {
  try {
    const response = await fetch(url, init);
    if (response.status === TOO_LARGE) {
      return { status: TOO_LARGE, ok: false, content: await explainTooLarge(response) };
    }
    const content = await (response.ok ? read(response) : readContent(response));
    return { status: response.status, ok: response.ok, content };
  } catch (error) {
    throw new NoAnswerError(error);
  }
}

async function readContent(response: Response): Promise<unknown> {
  return response.status === 204 ? null : response.json();
}

async function explainTooLarge(response: Response): Promise<unknown> {
  const text = await response.text();
  try {
    return errorReplySchema.parse(JSON.parse(text));
  } catch {
    return { error: "That's more than the app takes in one go." };
  }
}
