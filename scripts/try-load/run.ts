import { parseArgs } from "node:util";

import { itemAt } from "../../src/lib/item-at.ts";
import { imitateServices } from "../try-compose/imitated-services.ts";
import { pageOf, photoOf } from "./make-files.ts";
import { inTurn, letEveryoneIn, readHome, search } from "./people.ts";
import { reportArrivals, reportTimes } from "./report.ts";
import { watchSignInPage } from "./sign-in-page.ts";

const PAGES = 20;
const A_SECOND = 1000;
const ONE_IN_FIVE = 5;

const { values } = parseArgs({
  options: {
    homes: { type: "string", default: "100" },
    searches: { type: "string", default: "10" },
    seconds: { type: "string", default: "120" },
  },
});
const homes = Number(values.homes);
const searches = Number(values.searches);
const photos = await inTurn(homes, photoOf);
const files = await inTurn(searches, async (person) => inTurn(PAGES, async (page) => pageOf(person, page)));
const imitated = await imitateServices({
  answerAfterMs: Number(values.seconds) * A_SECOND,
  doubtsOneIn: ONE_IN_FIVE,
});
try {
  await tryEverythingAtOnce();
} finally {
  imitated.close();
}

async function tryEverythingAtOnce(): Promise<void> {
  const visitors = await letEveryoneIn(homes + searches);
  console.info(`${visitors.length} people are signed in and upload now.`);
  const everyoneIsDone = new AbortController();
  const watching = watchSignInPage(everyoneIsDone.signal);
  const [read, searched] = await Promise.all([
    Promise.allSettled(photos.map(async (photo, person) => readHome(itemAt(visitors, person), photo))),
    Promise.allSettled(files.map(async (pages, person) => search(itemAt(visitors, homes + person), pages))),
  ]);
  everyoneIsDone.abort();
  reportArrivals("Homes", read);
  reportArrivals("Searches", searched);
  reportTimes("Opening the sign-in page took", await watching);
  const { calls, repeated, mostAtOnce } = imitated.tally();
  console.info(`Claude was asked ${calls} times, ${mostAtOnce} at once at most, and ${repeated} times the same again.`);
}
