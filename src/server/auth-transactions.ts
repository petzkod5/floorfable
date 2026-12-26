import { AsyncLocalStorage } from "node:async_hooks";

import type { Transaction } from "kysely";

import { BUSY } from "../lib/auth-messages.ts";
import { refuseBusy } from "./auth-refusal.ts";
import { poolFor, repeatIfUndone, shareTransaction } from "./current-database.ts";
import { openDatabase } from "./database.ts";
import type { Database } from "./database.ts";
import { shareAccess } from "./locks.ts";
import { hashAhead, rememberHashes } from "./password-turns.ts";
import type { NewPassword } from "./password-turns.ts";
import { hideTheRest } from "./same-time.ts";
import type { Tables } from "./tables.ts";
import { leaveLinesWith, takeTurn } from "./turns.ts";

type Handler = (request: Request) => Promise<Response>;
type Work<Result> = (transaction: Transaction<Tables>) => Promise<Result>;
type Begin = <Result>(work: Work<Result>) => Promise<Result>;
type Line = { name: string; atOnce: number };
type Opening = { firstStep: () => Promise<void>; line: Line | null };

const SIGN_UPS: Line = { name: "sign-ups", atOnce: 2 };
const LONGEST_TRANSACTION_MS = 5000;
const USUAL: Opening = { firstStep: shareAccess, line: null };

const requests = new AsyncLocalStorage<{ opening: Opening }>();

export function authPool(): Database {
  return poolFor("auth", (address) => shareTransactionsOf(openDatabase(address)));
}

export function rememberOpenings(handler: Handler): Handler {
  const answer: Handler = async (request) => requests.run({ opening: USUAL }, async () => handler(request));
  return async (request) => leaveLinesWith(request.signal, async () => rememberHashes(async () => answer(request)));
}

export async function beginSignUpWith(firstStep: Opening["firstStep"], chosen: NewPassword): Promise<void> {
  await hashAhead(chosen);
  hideTheRest();
  beginWith({ firstStep, line: SIGN_UPS });
}

export async function beginResetWith(
  firstStep: Opening["firstStep"],
  chosen: NewPassword & { link: string },
): Promise<void> {
  await hashAhead(chosen);
  beginWith({ firstStep, line: { name: chosen.link, atOnce: 1 } });
}

function beginWith(opening: Opening): void {
  const request = requests.getStore();
  if (!request) {
    throw new Error("This has to come through the handler of auth().");
  }
  request.opening = opening;
}

function shareTransactionsOf(database: Database): Database {
  const open = database.transaction.bind(database);
  return Object.assign(database, {
    transaction: () => {
      const builder = open();
      const begin: Begin = builder.execute.bind(builder);
      return Object.assign(builder, { execute: async <Result>(work: Work<Result>) => transactForAuth(begin, work) });
    },
  });
}

async function transactForAuth<Result>(begin: Begin, work: Work<Result>): Promise<Result> {
  const { firstStep, line } = takeOpening();
  const workInTime: Work<Result> = async (transaction) =>
    giveUpInTime(async () => {
      await firstStep();
      return work(transaction);
    });
  const share: Work<Result> = async (transaction) => shareTransaction(transaction, async () => workInTime(transaction));
  const run = async (): Promise<Result> => repeatIfUndone(async () => begin(share));
  const result = line ? await takeTurn(line.name, run, line.atOnce) : await run();
  if (result === BUSY) {
    throw refuseBusy();
  }
  return result;
}

function takeOpening(): Opening {
  const request = requests.getStore();
  const opening = request?.opening ?? USUAL;
  if (request) {
    request.opening = USUAL;
  }
  return opening;
}

async function giveUpInTime<Result>(work: () => Promise<Result>): Promise<Result> {
  const { promise: tooLate, reject } = Promise.withResolvers<never>();
  const timer = setTimeout(() => {
    reject(refuseBusy());
  }, LONGEST_TRANSACTION_MS);
  try {
    return await Promise.race([work(), tooLate]);
  } finally {
    clearTimeout(timer);
  }
}
