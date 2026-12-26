import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { errorReplySchema } from "../../../lib/api-replies.ts";
import { MAX_FABLES, OWNER_HEADER } from "../../../lib/fable.ts";
import { SAMPLE_IMAGE, samplePlan } from "../../../lib/sample.ts";
import { currentDatabase } from "../../../server/current-database.ts";
import { newUser, tempAccounts } from "../../../test/accounts.ts";
import { change, open, post, read, readSample, save, settings, titles, withId } from "../../../test/fables.ts";
import { GET as getPicture } from "./[id]/picture/route.ts";
import { DELETE as deleteFable, GET as getFable } from "./[id]/route.ts";
import { GET as list } from "./route.ts";

tempAccounts();

type Headers = Record<string, string>;
const ADDRESS = "http://localhost/api/fables";
const CROSS_SITE = { "sec-fetch-site": "cross-site" };
const sunSettings = {
  place: { name: "London", latitude: 51.5, longitude: -0.12, zone: "Europe/London" },
  date: "2026-06-21",
  minutes: 720,
  facing: 90,
};
const onMars = { ...sunSettings, place: { ...sunSettings.place, zone: "Mars/Olympus" } };

const remove = (headers: Headers) => new Request(ADDRESS, { method: "DELETE", headers });
async function statusesFor(headers: Headers, id: string) {
  const responses = [
    await getFable(read(headers), withId(id)),
    await getPicture(read(headers), withId(id)),
    await change(headers, id, { title: "Mine now" }),
    await deleteFable(remove(headers), withId(id)),
  ];
  return responses.map(({ status }) => status);
}

describe("saving and opening Fables", () => {
  it("keeps the plan, the picture and the settings for later", async () => {
    const person = await newUser("saver@example.com");
    const withSun = { units: "m", sun: { on: true, settings: sunSettings } };
    const id = await save(person, { title: "  Our flat  ", settings: withSun });
    const { width, height } = SAMPLE_IMAGE;

    await expect(open(person, id)).resolves.toMatchObject({
      id,
      title: "Our flat",
      width,
      height,
      plan: samplePlan,
      settings: withSun,
    });

    const image = await getPicture(read(person), withId(id));

    expect(image.headers.get("content-type")).toBe("image/png");
    expect(image.headers.get("x-content-type-options")).toBe("nosniff");
    expect(new Uint8Array(await image.arrayBuffer())).toStrictEqual(await readSample());
  });

  it("still saves a picture that was read when larger ones were allowed", async () => {
    const person = await newUser("large@example.com");
    const large = sharp({ create: { width: 10_000, height: 10_000, channels: 3, background: "#fff" } });
    const picture = await large.png({ compressionLevel: 1 }).toBuffer();
    const { status } = await post(person, {}, new File([new Uint8Array(picture)], "plan.png"));

    expect(status).toBe(201);
  });

  it("keeps the paint on the walls, and opens Fables saved before there was any", async () => {
    const person = await newUser("painter@example.com");
    const paint = [{ x: 1.5, z: -2, color: "#24385e" }];
    const painted = await save(person, { settings: { ...settings, paint } });
    const older = await save(person);

    await expect(open(person, painted)).resolves.toMatchObject({ settings: { paint } });
    await expect(open(person, older)).resolves.toMatchObject({ settings: { paint: [] } });
  });

  it("keeps a plan with a character that a name can't have", async () => {
    const person = await newUser("pdf-reader@example.com");
    const plan = { ...samplePlan, notes: ["Scale\u0000 1:100"] };

    await expect(open(person, await save(person, { plan }))).resolves.toMatchObject({ plan });
  });

  it("changes the name and settings, and moves the Fable to the top", async () => {
    const person = await newUser("editor@example.com");
    const id = await save(person, { title: "First" });
    await save(person, { title: "Second" });

    await expect(titles(person)).resolves.toStrictEqual(["Second", "First"]);

    const changes = { title: "Renamed", settings: { ...settings, units: "ft" } };
    const changed = await change(person, id, changes);

    await expect(changed.json()).resolves.toStrictEqual({ id, revision: 2 });
    await expect(open(person, id)).resolves.toMatchObject({ ...changes, plan: samplePlan, revision: 2 });
    await expect(titles(person)).resolves.toStrictEqual(["Renamed", "Second"]);
  });

  it("deletes one Fable and leaves the rest", async () => {
    const person = await newUser("deleter@example.com");
    await save(person, { title: "Keep" });
    const id = await save(person, { title: "Drop" });
    const first = await deleteFable(remove(person), withId(id));
    const second = await deleteFable(remove(person), withId(id));

    expect([first.status, second.status]).toStrictEqual([204, 404]);
    await expect(titles(person)).resolves.toStrictEqual(["Keep"]);
  });
});

describe("whose Fables they are", () => {
  it("keeps each person's Fables to themselves", async () => {
    const ann = await newUser("ann@example.com");
    const bob = await newUser("bob@example.com");
    const id = await save(ann, { title: "Ann's house" });

    await expect(titles(bob)).resolves.toStrictEqual([]);
    await expect(statusesFor(bob, id)).resolves.toStrictEqual([404, 404, 404, 404]);
    await expect(open(ann, id)).resolves.toMatchObject({ title: "Ann's house" });
  });

  it("answers nothing meant for whoever was signed in before", async () => {
    const bob = await newUser("later@example.com");
    const id = await save(bob);
    const oldTab = { ...bob, [OWNER_HEADER]: "whoever was here before" };
    const saved = await post(oldTab);
    const listed = await list(read(oldTab));

    expect([saved.status, listed.status]).toStrictEqual([401, 401]);
    await expect(statusesFor(oldTab, id)).resolves.toStrictEqual([401, 401, 401, 401]);
    await expect(titles(bob)).resolves.toStrictEqual(["Flat"]);
  });

  it("needs somebody signed in for everything", async () => {
    const id = await save(await newUser("owner@example.com"));
    const listed = await list(read({}));
    const saved = await post({});

    expect([listed.status, saved.status]).toStrictEqual([401, 401]);
    await expect(statusesFor({}, id)).resolves.toStrictEqual([401, 401, 401, 401]);
    await expect(statusesFor({ cookie: "better-auth.session_token=made-up" }, id)).resolves.toStrictEqual([
      401, 401, 401, 401,
    ]);
  });

  it("deletes a person's Fables along with their account", async () => {
    const id = await save(await newUser("leaver@example.com"));
    const database = currentDatabase();
    await database.deleteFrom("users").where("email", "=", "leaver@example.com").execute();

    await expect(database.selectFrom("fables").select("id").where("id", "=", id).execute()).resolves.toStrictEqual([]);
  });

  it("refuses changes that come from other websites", async () => {
    const person = await newUser("cross@example.com");
    const id = await save(person);
    const elsewhere = { ...person, ...CROSS_SITE };
    const oldBrowser = { ...person, origin: "http://evil.example", host: "localhost" };
    const responses = [
      await post(elsewhere),
      await deleteFable(remove(elsewhere), withId(id)),
      await change(elsewhere, id, { title: "x" }),
      await deleteFable(remove(oldBrowser), withId(id)),
      await deleteFable(remove({ ...oldBrowser, origin: "null" }), withId(id)),
    ];

    expect(responses.map(({ status }) => status)).toStrictEqual([403, 403, 403, 403, 403]);
    await expect(titles(person)).resolves.toStrictEqual(["Flat"]);
  });
});

describe("bad Fables", () => {
  it.each([
    ["a name that's too long", { title: "x".repeat(81) }, "80 characters"],
    ["a name that can't be saved", { title: "Home\0" }, "can't be saved"],
    ["a plan that isn't JSON", { plan: "{oops" }, ""],
    ["settings with a made-up time zone", { settings: { units: "ft", sun: { on: true, settings: onMars } } }, ""],
    ["no size", { width: "" }, ""],
  ])("rejects %s", async (name, fields, words) => {
    const person = await newUser(`${name.replaceAll(/\W/gu, "-")}@example.com`);
    const response = await post(person, fields);
    const { error } = errorReplySchema.parse(await response.json());

    expect(response.status).toBe(400);
    expect(error).toContain(words);
    await expect(titles(person)).resolves.toStrictEqual([]);
  });

  it("rejects a file that isn't a picture, or no picture at all", async () => {
    const person = await newUser("notapicture@example.com");
    const drawing = await post(person, {}, new File(["<svg onload=alert(1)>"], "plan.svg", { type: "image/svg+xml" }));
    const nothing = await post(person, {}, null);

    expect([drawing.status, nothing.status]).toStrictEqual([415, 400]);
  });

  it.each([{}, { floors: [{ storey: 0, plan: { walls: 1 } }] }])("rejects the change %o", async (changes) => {
    const person = await newUser(`change-${JSON.stringify(changes).length}@example.com`);
    const id = await save(person);
    const response = await change(person, id, changes);

    expect(response.status).toBe(400);
  });

  it(`stops at ${MAX_FABLES} Fables, also when the last ones arrive together`, async () => {
    const person = await newUser("hoarder@example.com");
    const responses = await Promise.all(Array.from({ length: MAX_FABLES + 2 }, async () => post(person)));
    const refused = responses.filter(({ status }) => status !== 201);
    const replies = await Promise.all(refused.map(async (response) => errorReplySchema.parse(await response.json())));

    expect(refused.map(({ status }) => status)).toStrictEqual([409, 409]);
    expect(replies).toMatchObject([{ reason: "full" }, { reason: "full" }]);
    await expect(titles(person)).resolves.toHaveLength(MAX_FABLES);
  });
});
