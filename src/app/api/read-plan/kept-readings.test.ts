import { readFile } from "node:fs/promises";

import { beforeAll, describe, expect, it } from "vitest";

import { readPlanReplySchema } from "../../../lib/api-replies.ts";
import type { RawPlan } from "../../../lib/plan/schema.ts";
import { SAMPLE_IMAGE } from "../../../lib/sample.ts";
import { prepareImage } from "../../../server/image.ts";
import { readingKey } from "../../../server/read-plan.ts";
import type { Reply } from "../../../server/reply.ts";
import { saveReading } from "../../../server/saved-readings.ts";
import { newUser, tempAccounts } from "../../../test/accounts.ts";
import { fakeClaude } from "../../../test/fake-claude.ts";
import { oneRoom } from "../../../test/one-room.ts";
import { POST } from "./route.ts";

const claude = fakeClaude();
tempAccounts();

let cookie = "";

const doubtful: Reply = { ...oneRoom, doors: [[100, 150, 190, 150]] };
const refused: Reply = { ...oneRoom, problem: "This is a photo of a cat.", outer_walls: [] };

function willSay(...replies: Reply[]): void {
  claude.requests = [];
  claude.whileAsked = () => {
    claude.reply = { text: JSON.stringify(replies[claude.requests.length - 1] ?? replies.at(-1)) };
  };
}

async function readSample(): Promise<File> {
  const picture = await readFile(`public${SAMPLE_IMAGE.src}`);
  return new File([new Uint8Array(picture)], "plan.png", { type: "image/png" });
}

async function upload(again = false): Promise<RawPlan> {
  const body = new FormData();
  body.set("plan", await readSample());
  if (again) {
    body.set("again", "yes");
  }
  const response = await POST(
    new Request("http://localhost/api/read-plan", { method: "POST", body, headers: { cookie } }),
  );
  return readPlanReplySchema.parse(await response.json()).plan;
}

describe("the readings that are kept", () => {
  beforeAll(async () => {
    ({ cookie } = await newUser("reader@example.com"));
  });

  it.each<[string, Reply]>([
    ["a refusal", refused],
    ["a plan without walls", { ...oneRoom, outer_walls: [] }],
    ["an impossible size", { ...oneRoom, measurements: [], guessed_width: 1e100 }],
  ])("never include %s, not even one saved earlier", async (_, answer) => {
    willSay(answer);
    const bad = await upload();
    willSay(oneRoom);
    const good = await upload();

    expect(good.walls).toHaveLength(4);
    expect(claude.requests).toHaveLength(1);

    willSay(answer);
    await upload(true);

    await expect(upload()).resolves.toStrictEqual(good);
    expect(claude.requests).toHaveLength(1);

    await saveReading(readingKey(await prepareImage(await readSample())), bad);
    willSay(oneRoom);

    await expect(upload()).resolves.toStrictEqual(good);
    expect(claude.requests).toHaveLength(1);
  });

  it("change from doubtful to good, but not back", async () => {
    willSay(doubtful);
    await upload();
    willSay(oneRoom);
    const good = await upload(true);
    willSay(doubtful);
    await upload(true);

    await expect(upload()).resolves.toStrictEqual(good);
    expect(claude.requests).toHaveLength(1);
  });

  it("include the first look when the second one is worse", async () => {
    willSay(doubtful, refused);
    const plan = await upload();

    expect(plan.problem).toBeNull();
    await expect(upload()).resolves.toStrictEqual(plan);
    expect(claude.requests).toHaveLength(2);
  });
});
