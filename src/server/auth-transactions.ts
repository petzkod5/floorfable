import { AsyncLocalStorage } from "node:async_hooks";

import type { Transaction } from "kysely";

import { poolFor, repeatIfUndone, shareTransaction } from "./current-database.ts";
import { openDatabase } from "./database.ts";
import type { Database } from "./database.ts";
import { shareAccess } from "./locks.ts";
import type { Tables } from "./tables.ts";
import { limitTurns } from "./turns.ts";

type Handler = (request: Request) => Promise<Response>;
type Step = () => Promise<void>;
type Work<Result> = (transaction: Transaction<Tables>) => Promise<Result>;
type Begin = <Result>(work: Work<Result>) => Promise<Result>;

const SIGN_UPS_AT_ONCE = 2;
const LONGEST_SIGN_UP_MS = 30_000;

const requests = new AsyncLocalStorage<{ firstStep: Step | null }>();
const signUpInTurn = limitTurns(SIGN_UPS_AT_ONCE, LONGEST_SIGN_UP_MS);

export function authPool(): Database {
  return poolFor("auth", (address) => shareTransactionsOf(openDatabase(address)));
}

export function rememberFirstSteps(handler: Handler): Handler {
  return async (request) => requests.run({ firstStep: null }, async () => handler(request));
}

export function beginSignUpWith(firstStep: Step): void {
  const request = requests.getStore();
  if (!request) {
    throw new Error("A sign-up has to come through the handler of auth().");
  }
  request.firstStep = firstStep;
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
  const firstStep = takeFirstStep();
  const run = async (): Promise<Result> =>
    repeatIfUndone(async () =>
      begin(async (transaction) =>
        shareTransaction(transaction, async () => {
          await (firstStep ?? shareAccess)();
          return work(transaction);
        }),
      ),
    );
  return firstStep ? signUpInTurn(run) : run();
}

function takeFirstStep(): Step | null {
  const request = requests.getStore();
  const firstStep = request?.firstStep ?? null;
  if (request) {
    request.firstStep = null;
  }
  return firstStep;
}
