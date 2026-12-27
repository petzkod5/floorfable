import { describe, expect, it } from "vitest";
import { z } from "zod";

import { MAX_UNFINISHED } from "../../../lib/readings.ts";
import { endConnectionsOf } from "../../../server/apps/connections.ts";
import { connect, callTool } from "../../../test/apps.ts";
import type { App } from "../../../test/apps.ts";
import { open, save } from "../../../test/fables.ts";
import { idOf } from "../../../test/people.ts";
import { MY_EMAIL, tempReaders } from "../../../test/readers.ts";
import { uploadDrawings } from "../../../test/readings.ts";
import { readPicture, work } from "../../../test/worker.ts";

const { claude, me } = tempReaders();

async function saveReadHome(): Promise<string> {
  const [upload = ""] = await uploadDrawings(me, 310);
  const { plan, picture } = await readPicture(me, upload);
  const { id, width, height } = picture;
  claude.requests = [];
  return save(me, { plan, picture: { id }, width, height });
}

async function startAgain(app: App, fable: string): Promise<string> {
  const { said } = await callTool(app, "read-plan-again", { fable, floor: 0 });
  return z.object({ reading: z.string() }).parse(said).reading;
}

describe("reading a plan again through an app", () => {
  it("asks Claude about the kept picture, and changes the Fable only when the reading is put in", async () => {
    const fable = await saveReadHome();
    const app = await connect(me);
    const reading = await startAgain(app, fable);
    await work();
    const before = await open(me, fable);
    const used = await callTool(app, "use-reading", { fable, revision: 1, reading });

    expect(claude.requests.length).toBeGreaterThan(0);
    expect(before.revision).toBe(1);
    expect(used).toMatchObject({ isRefused: false, said: { revision: 2 } });
    await expect(open(me, fable)).resolves.toMatchObject({ picture: before.picture, revision: 2 });
  });

  it("has the studio's limit, and costs nothing when the app is disconnected first", async () => {
    const fable = await saveReadHome();
    const app = await connect(me);
    await Promise.all(Array.from({ length: MAX_UNFINISHED }, async () => startAgain(app, fable)));
    const oneMore = await callTool(app, "read-plan-again", { fable, floor: 0 });
    await endConnectionsOf([await idOf(MY_EMAIL)]);
    await work();

    expect(oneMore.isRefused).toBe(true);
    expect(claude.requests).toHaveLength(0);
  });
});
