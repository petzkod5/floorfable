import type { BUSY } from "../../lib/auth-messages.ts";
import { transact } from "../current-database.ts";
import { holdPerson, holdPersonUnlessBusy, writeWhileSignedIn } from "../people.ts";
import type { SignedInUser } from "../people.ts";
import { waitForTurn } from "../picture-line.ts";
import { endInterrupted, findInterruptedPeople } from "./interrupted.ts";
import { printLog, recordEnded } from "./task-log.ts";
import type { TaskLog } from "./task-log.ts";

type Change<Result> = (log: TaskLog) => Promise<Result> | Result;
type Changed<Result> = { result: Result; log: TaskLog };

export async function changeOwnReadings<Result>(
  user: SignedInUser,
  change: Change<Result>,
): Promise<Result | "signed-out" | typeof BUSY> {
  const changed = await writeWhileSignedIn(user, async () => changeAfterInterrupted(user.id, change));
  return typeof changed === "string" ? changed : printed(changed);
}

export async function changeReadingsOf<Result>(userId: string, change: Change<Result>): Promise<Result | "no-account"> {
  const changed = await waitForTurn({ line: `readings of ${userId}` }, async () =>
    transact(async () => ((await holdPerson(userId)) ? changeAfterInterrupted(userId, change) : "no-account")),
  );
  return typeof changed === "string" ? changed : printed(changed);
}

export async function changeReadingsUnlessBusy<Result>(userId: string, change: Change<Result>): Promise<Result | null> {
  const changed = await transact(async () =>
    (await holdPersonUnlessBusy(userId)) ? changeAfterInterrupted(userId, change) : null,
  );
  return changed && printed(changed);
}

export async function noteInterrupted(isWanted: (userId: string) => boolean = () => true): Promise<void> {
  const people = await findInterruptedPeople();
  const wanted = people.filter((userId) => isWanted(userId));
  const outcomes = await Promise.allSettled(wanted.map(async (userId) => changeReadingsUnlessBusy(userId, () => null)));
  const failure = outcomes.find(({ status }) => status === "rejected");
  if (failure?.status === "rejected") {
    throw failure.reason;
  }
}

async function changeAfterInterrupted<Result>(userId: string, change: Change<Result>): Promise<Changed<Result>> {
  const log: TaskLog = [];
  await endInterrupted(userId, log);
  return { result: await change(log), log };
}

function printed<Result>({ result, log }: Changed<Result>): Result {
  printLog(log);
  recordEnded(log);
  return result;
}
