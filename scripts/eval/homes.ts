import { mkdir, writeFile } from "node:fs/promises";

import type { Home } from "../../src/lib/home/home.ts";
import { isStarter } from "../../src/lib/home/starter-home.ts";
import { drawPlan } from "../../src/server/mcp/draw-plan.ts";
import { Conversation } from "./conversation.ts";
import { WISHES } from "./home-cases.ts";
import type { Wish } from "./home-cases.ts";
import { readHomeOptions } from "./home-options.ts";
import { printHomes } from "./home-report.ts";
import type { HomeResult } from "./home-report.ts";
import { areaOf, listChanges, listFaults, listMisses } from "./judge-home.ts";

const OUTPUT_FOLDER = ".cache/eval/homes";
const HOMES_AT_ONCE = 5;
const REPLIES = ["You decide the rest.", "Yes, that's right. Draw it.", "Yes, go on until it's finished."];

const { wishes, spendingLimit } = readHomeOptions();
const waiting = [...wishes];
const results: HomeResult[] = [];
let spent = 0;

await mkdir(OUTPUT_FOLDER, { recursive: true });
await Promise.all(Array.from({ length: HOMES_AT_ONCE }, async () => drawNext()));
printHomes(results);
const skipped = waiting.length > 0 ? `. Skipped ${waiting.length} homes at the $${spendingLimit} limit.` : "";
console.info(`\nSpent about $${spent.toFixed(3)}${skipped}`);

function canSpend(): boolean {
  return spent < spendingLimit;
}

async function drawNext(): Promise<void> {
  const name = canSpend() ? waiting.shift() : undefined;
  const wish = WISHES.get(name ?? "");
  if (name !== undefined && wish) {
    results.push(await drawOne(name, wish));
    await drawNext();
  }
}

async function drawOne(name: string, wish: Wish): Promise<HomeResult> {
  const conversation = new Conversation(canSpend, (dollars) => {
    spent += dollars;
  });
  let drawn: Home | null = null;
  let problem: string | null = null;
  try {
    await conversation.say(wish.words);
    await replyUntilDrawn(conversation, [...REPLIES]);
    drawn = conversation.home;
    await savePictures(name, drawn);
    if (wish.later !== undefined) {
      await conversation.say(wish.later);
      await savePictures(`${name}-later`, conversation.home);
    }
  } catch (error) {
    problem = error instanceof Error ? error.message : String(error);
  }
  const { exchanges, refusals, home } = conversation;
  await writeFile(`${OUTPUT_FOLDER}/${name}.json`, JSON.stringify({ exchanges, refusals }, null, 2));
  return {
    wish: name,
    messages: exchanges.length,
    calls: sum(exchanges.map(({ calls }) => calls)),
    refused: refusals.length,
    dollars: sum(exchanges.map(({ dollars }) => dollars)),
    seconds: sum(exchanges.map(({ seconds }) => seconds)),
    area: areaOf(home.house.levels.flatMap(({ placed }) => placed.rooms)),
    faults: listFaults(home),
    misses: listMisses(home, wish.expected),
    changed: drawn && wish.later !== undefined ? listChanges(drawn, home) : null,
    problem,
  };
}

async function replyUntilDrawn(conversation: Conversation, replies: string[]): Promise<void> {
  const reply = isStarter(conversation.home) ? replies.shift() : undefined;
  if (reply !== undefined) {
    await conversation.say(reply);
    await replyUntilDrawn(conversation, replies);
  }
}

async function savePictures(name: string, home: Home): Promise<void> {
  const opened = { home, view: { units: "m", sun: { on: false, settings: null } } } as const;
  await Promise.all(
    home.house.levels.map(async (level) => {
      const { png } = await drawPlan(opened, level);
      await writeFile(`${OUTPUT_FOLDER}/${name}-floor${level.storey}.png`, png);
    }),
  );
}

function sum(amounts: number[]): number {
  return amounts.reduce((total, amount) => total + amount, 0);
}
