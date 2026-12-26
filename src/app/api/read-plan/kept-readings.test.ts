import { beforeAll, describe, expect, it } from "vitest";

import type { RawPlan } from "../../../lib/plan/schema.ts";
import { prepareImage } from "../../../server/image.ts";
import { readingKey } from "../../../server/read-plan.ts";
import type { Reply } from "../../../server/reply.ts";
import { saveReading } from "../../../server/saved-readings.ts";
import { newUser, tempAccounts } from "../../../test/accounts.ts";
import { readSample } from "../../../test/fables.ts";
import { fakeClaude } from "../../../test/fake-claude.ts";
import { fakeStorage } from "../../../test/fake-storage.ts";
import { oneRoom } from "../../../test/one-room.ts";
import { readPlanIn, upload } from "../../../test/pictures.ts";

const claude = fakeClaude();
fakeStorage();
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

async function read(again = false): Promise<RawPlan> {
  const headers = { cookie };
  const { plan } = await readPlanIn(headers, await upload(headers, await readSample()), { again });
  return plan;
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
    const bad = await read();
    willSay(oneRoom);
    const good = await read();

    expect(good.walls).toHaveLength(4);
    expect(claude.requests).toHaveLength(1);

    willSay(answer);
    await read(true);

    await expect(read()).resolves.toStrictEqual(good);
    expect(claude.requests).toHaveLength(1);

    const image = await prepareImage(new Blob([await readSample()]));
    await saveReading(readingKey(image), bad);
    willSay(oneRoom);

    await expect(read()).resolves.toStrictEqual(good);
    expect(claude.requests).toHaveLength(1);
  });

  it("change from doubtful to good, but not back", async () => {
    willSay(doubtful);
    await read();
    willSay(oneRoom);
    const good = await read(true);
    willSay(doubtful);
    await read(true);

    await expect(read()).resolves.toStrictEqual(good);
    expect(claude.requests).toHaveLength(1);
  });

  it("include the first look when the second one is worse", async () => {
    willSay(doubtful, refused);
    const plan = await read();

    expect(plan.problem).toBeNull();
    await expect(read()).resolves.toStrictEqual(plan);
    expect(claude.requests).toHaveLength(2);
  });
});
