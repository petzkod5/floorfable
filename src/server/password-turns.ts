import { AsyncLocalStorage } from "node:async_hooks";

import { BUSY } from "../lib/auth-messages.ts";
import { refuseBusy } from "./auth-refusal.ts";
import { checkPassword, hashPassword } from "./passwords.ts";
import { takeTurn } from "./turns.ts";

type Work<Result> = () => Promise<Result | typeof BUSY>;
type Line = { name: string; atOnce: number };
export type NewPassword = { password: string; link: string | null; checkAgain?: () => Promise<void> };

const ANYONE: Line = { name: "passwords", atOnce: 2 };
const LINK_HOLDERS: Line = { name: "passwords of people with a link", atOnce: 1 };

const requests = new AsyncLocalStorage<Map<string, string>>();

export async function rememberHashes<Result>(work: () => Promise<Result>): Promise<Result> {
  return requests.run(new Map(), work);
}

export async function hashAhead({ password, link, checkAgain }: NewPassword): Promise<void> {
  const hash = async (): Promise<string> => {
    await checkAgain?.();
    return hashPassword(password);
  };
  const made =
    link === null
      ? await inTurn(ANYONE, hash)
      : await inTurn({ name: link, atOnce: 1 }, async () => inTurn(LINK_HOLDERS, hash));
  hashesOfRequest().set(password, made);
}

export async function hashOnce(password: string): Promise<string> {
  return hashesOfRequest().get(password) ?? checkForSignIn(async () => hashPassword(password));
}

export async function checkInTurn(password: string, stored: string): Promise<boolean> {
  const isRight = await checkForSignIn(async () => checkPassword(password, stored));
  if (isRight) {
    hashesOfRequest().set(password, stored);
  }
  return isRight;
}

export function wasCheckedAgainst(password: string, stored: string): boolean {
  return hashesOfRequest().get(password) === stored;
}

function hashesOfRequest(): Map<string, string> {
  const hashes = requests.getStore();
  if (!hashes) {
    throw new Error("This has to come through the handler of auth().");
  }
  return hashes;
}

async function checkForSignIn<Result>(check: () => Promise<Result>): Promise<Result> {
  return inTurn(ANYONE, async () => {
    try {
      return await check();
    } catch (error) {
      console.error("A password couldn't be checked:", error);
      return BUSY;
    }
  });
}

async function inTurn<Result>({ name, atOnce }: Line, work: Work<Result>): Promise<Result> {
  const result = await takeTurn(name, work, atOnce);
  if (result === BUSY) {
    throw refuseBusy();
  }
  return result;
}
