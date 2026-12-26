import { AsyncLocalStorage } from "node:async_hooks";

import type { Transaction } from "kysely";

import { BUSY } from "../lib/auth-messages.ts";
import { authRefusal } from "./auth-refusal.ts";
import { poolFor, repeatIfUndone, shareTransaction } from "./current-database.ts";
import { openDatabase } from "./database.ts";
import type { Database } from "./database.ts";
import { shareAccess } from "./locks.ts";
import type { Tables } from "./tables.ts";
import { limitTurns, takeTurn } from "./turns.ts";
import type { Turns } from "./turns.ts";

type Handler = (request: Request) => Promise<Response>;
type Work<Result> = (transaction: Transaction<Tables>) => Promise<Result>;
type Begin = <Result>(work: Work<Result>) => Promise<Result>;
type Opening = { firstStep: () => Promise<void>; inTurn: Turns };

const SIGN_UPS_AT_ONCE = 2;
const LONGEST_TURN_MS = 30_000;
const LONGEST_TRANSACTION_MS = 5000;
const USUAL: Opening = { firstStep: shareAccess, inTurn: async (work) => work() };

const requests = new AsyncLocalStorage<{ opening: Opening }>();
const signUpInTurn = limitTurns(SIGN_UPS_AT_ONCE, LONGEST_TURN_MS);

export function authPool(): Database {
  return poolFor("auth", (address) => shareTransactionsOf(openDatabase(address)));
}

export function rememberOpenings(handler: Handler): Handler {
  return async (request) => requests.run({ opening: USUAL }, async () => handler(request));
}

export function beginSignUpWith(firstStep: Opening["firstStep"]): void {
  beginWith({ firstStep, inTurn: signUpInTurn });
}

export function beginResetWith(userId: string, firstStep: Opening["firstStep"]): void {
  beginWith({ firstStep, inTurn: async (work) => takeTurn(userId, work) });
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
  const { firstStep, inTurn } = takeOpening();
  const workInTime: Work<Result> = async (transaction) =>
    giveUpInTime(async () => {
      await firstStep();
      return work(transaction);
    });
  const share: Work<Result> = async (transaction) => shareTransaction(transaction, async () => workInTime(transaction));
  return inTurn(async () => repeatIfUndone(async () => begin(share)));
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
    reject(authRefusal("SERVICE_UNAVAILABLE", BUSY));
  }, LONGEST_TRANSACTION_MS);
  try {
    return await Promise.race([work(), tooLate]);
  } finally {
    clearTimeout(timer);
  }
}
