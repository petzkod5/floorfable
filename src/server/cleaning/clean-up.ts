import { currentDatabase, transactUnlessBusy } from "../current-database.ts";
import { changeReadingsUnlessBusy } from "../readings/change-readings.ts";
import { attempt } from "../worker/repeat.ts";
import { beginCleaning, endCleaning, isStillCleaning } from "./cleaning-turn.ts";
import { forgetEndedReadings } from "./ended-readings.ts";
import { deleteIfNeverConfirmed, findNeverConfirmed } from "./never-confirmed.ts";
import { deleteOldFiles } from "./old-files.ts";
import { deleteOldPictures } from "./old-pictures.ts";
import { deleteOldReadings } from "./old-readings.ts";
import { deleteExpiredSignIns } from "./old-sign-ins.ts";
import { countOldUses } from "./old-uses.ts";

type IsMine = () => Promise<boolean>;

const PROBLEM = "Something old couldn't be deleted";
const MOST_ROUNDS = 3;

export async function cleanUp(stop: AbortSignal): Promise<void> {
  const claim = await beginCleaning();
  if (claim === null) {
    return;
  }
  const isMine = async (): Promise<boolean> => !stop.aborted && (await isStillCleaning(claim));
  try {
    await attempt(PROBLEM, async () => cleanAccounts(isMine));
    await attempt(PROBLEM, async () => cleanPeople(isMine));
    await attempt(PROBLEM, async () => countOldUses(isMine));
    await attempt(PROBLEM, async () => deleteOldFiles(isMine));
  } finally {
    await endCleaning(claim);
  }
}

async function cleanAccounts(isMine: IsMine): Promise<void> {
  await attempt(PROBLEM, async () => deleteExpiredSignIns(isMine));
  await forEach(await findNeverConfirmed(), async (account) =>
    transactUnlessBusy(async () => onlyIf(isMine, async () => deleteIfNeverConfirmed(account))),
  );
}

async function cleanPeople(isMine: IsMine): Promise<void> {
  const people = await currentDatabase().selectFrom("users").select("id").orderBy("id").execute();
  const userIds = people.map(({ id }) => id);
  await cleanUnlessBusy(userIds, isMine);
  await forEach(userIds, async (userId) => forgetEndedReadings(userId, isMine));
}

async function cleanUnlessBusy(userIds: string[], isMine: IsMine, rounds = MOST_ROUNDS): Promise<void> {
  const busy: string[] = [];
  await forEach(userIds, async (userId) => {
    const isDone = await changeReadingsUnlessBusy(userId, async (log) => {
      await onlyIf(isMine, async () => {
        await deleteOldReadings(userId, log);
        await deleteOldPictures(userId);
      });
      return true;
    });
    if (isDone === null) {
      busy.push(userId);
    }
  });
  if (busy.length > 0 && rounds > 1) {
    await cleanUnlessBusy(busy, isMine, rounds - 1);
  }
}

async function onlyIf(isMine: IsMine, clean: () => Promise<void>): Promise<void> {
  if (await isMine()) {
    await clean();
  }
}

async function forEach<Item>(items: Item[], clean: (item: Item) => Promise<unknown>): Promise<void> {
  await Array.fromAsync(items, async (item) => attempt(PROBLEM, async () => clean(item)));
}
