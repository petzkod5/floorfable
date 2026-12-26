import sharp from "sharp";
import { beforeAll, beforeEach, describe, expect, it } from "vitest";

import { errorReplySchema, readPlanReplySchema } from "../../../lib/api-replies.ts";
import { itemAt } from "../../../lib/item-at.ts";
import { SAMPLE_IMAGE } from "../../../lib/sample.ts";
import { saveSignIn } from "../../../server/settings.ts";
import { newUser, tempAccounts } from "../../../test/accounts.ts";
import { fillAllRoom, readSample, save } from "../../../test/fables.ts";
import { fakeClaude } from "../../../test/fake-claude.ts";
import type { FakeError } from "../../../test/fake-claude.ts";
import { fakeStorage } from "../../../test/fake-storage.ts";
import { oneRoom } from "../../../test/one-room.ts";
import { readPlanIn, readUpload, upload } from "../../../test/pictures.ts";

const claude = fakeClaude();
const storage = fakeStorage();
tempAccounts();

let cookie = "";

type ReadOptions = { headers?: { cookie: string }; again?: boolean; fable?: string };

async function ask({ headers = { cookie }, ...question }: ReadOptions = {}) {
  return readUpload(headers, await upload(headers, await readSample()), question);
}

async function readPlan(options?: ReadOptions) {
  const response = await ask(options);
  const { plan, picture } = readPlanReplySchema.parse(await response.json());
  return { status: response.status, plan, picture };
}

async function explain(response: Response) {
  const { error } = errorReplySchema.parse(await response.json());
  return { status: response.status, error };
}

async function failToRead(options?: ReadOptions) {
  return explain(await ask(options));
}

describe("POST /api/read-plan", () => {
  beforeAll(async () => {
    ({ cookie } = await newUser("reader@example.com"));
  });

  beforeEach(() => storage.files.clear());

  it("returns the plan with positions on the picture that Claude saw, which is kept", async () => {
    claude.reply = { text: JSON.stringify(oneRoom) };
    const { status, plan, picture } = await readPlan();
    const kept = await sharp(itemAt([...storage.files.values()], 1)).metadata();
    const [question] = itemAt(claude.requests, 0).messages;

    expect(status).toBe(200);
    expect(picture.width).toBeLessThan(SAMPLE_IMAGE.width);
    expect(kept).toMatchObject({ width: picture.width, height: picture.height });
    expect(question?.content[1]?.text).toContain(`${picture.width} by ${picture.height} pixels`);
    expect(plan.walls[0]).toStrictEqual({
      start: { x: 10, y: 10 },
      end: { x: 410, y: 10 },
      thickness: 20,
      exterior: true,
    });
    expect(plan.openings.map(({ kind }) => kind)).toStrictEqual(["door", "window"]);
    expect(plan.rooms[0]?.corners[2]).toStrictEqual({ x: 410, y: 310 });
    expect(plan.stairs).toStrictEqual([
      {
        way: "up",
        width: 60,
        path: [
          { x: 300, y: 260 },
          { x: 300, y: 60 },
        ],
      },
    ]);
  });

  it("pays for the same picture only once, unless asked to read it again", async () => {
    claude.reply = { text: JSON.stringify(oneRoom) };
    const { plan, picture } = await readPlan();

    await expect(readPlan()).resolves.toMatchObject({ plan });
    expect(claude.requests).toHaveLength(1);

    const again = await readPlanIn({ cookie }, picture.id, { again: true });

    expect(again.picture).toStrictEqual(picture);

    expect(claude.requests.map(({ model }) => model)).toStrictEqual(["claude-sonnet-5-6", "claude-opus-5-6"]);
  });

  it("takes one more careful look when doors and windows match no wall", async () => {
    claude.reply = { text: JSON.stringify({ ...oneRoom, doors: [[100, 150, 190, 150]] }) };
    const { status } = await readPlan();

    expect(status).toBe(200);
    expect(claude.requests.map(({ model }) => model)).toStrictEqual(["claude-sonnet-5-6", "claude-opus-5-6"]);
  });

  it("finishes a plan when sign-in is turned off meanwhile, but asks Claude nothing more", async () => {
    claude.reply = { text: JSON.stringify({ ...oneRoom, doors: [[100, 150, 190, 150]] }) };
    claude.whileAsked = async () => saveSignIn("off");
    const picture = await upload({ cookie }, await readSample());
    const { status } = await readUpload({ cookie }, picture);
    const next = await readUpload({ cookie }, picture);
    await saveSignIn("on");

    expect([status, next.status]).toStrictEqual([200, 401]);
    expect(claude.requests).toHaveLength(1);
  });

  it("doesn't pay for a second look at something that isn't a floor plan", async () => {
    claude.reply = {
      text: JSON.stringify({
        ...oneRoom,
        problem: "This is a photo of a cat.",
        outer_walls: [],
        doors: [],
        windows: [],
        rooms: [],
      }),
    };
    const { plan } = await readPlan();

    expect(plan.problem).toBe("This is a photo of a cat.");
    expect(claude.requests).toHaveLength(1);
  });

  it("doesn't save readings that failed", async () => {
    claude.reply = { stop: "refusal" };
    await failToRead();
    claude.reply = { text: JSON.stringify(oneRoom) };
    const { status } = await readPlan();

    expect(status).toBe(200);
  });

  it("asks once more when the output doesn't fit the schema, then gives up", async () => {
    claude.reply = { stop: "schema_enforcement_failed", text: "{}" };
    const result = await failToRead();

    expect(claude.requests).toHaveLength(2);
    expect(result).toStrictEqual({ status: 503, error: "The plan came back incomplete. Try again." });
  });

  it.each([
    [{ stop: "refusal" }, 422, "declined"],
    [{ stop: "max_tokens", text: '{"problem": nu' }, 422, "too detailed"],
  ])("explains the problem for %o", async (next, status, words) => {
    claude.reply = next;
    const result = await failToRead();

    expect(result.status).toBe(status);
    expect(result.error).toContain(words);
  });

  it.each<[number, FakeError]>([
    [400, { type: "invalid_request_error", message: "You have reached your specified workspace API usage limits." }],
    [400, { type: "invalid_request_error", message: "Your credit balance is too low to access the Anthropic API." }],
    [402, { type: "billing_error", message: "Check your payment details." }],
    [429, { type: "rate_limit_error", message: "Slow down.", details: { error_code: "enforced_spend_limit_reached" } }],
  ])("says that readings are paused when the money ran out: %i %o", async (status, error) => {
    claude.reply = { status, error };

    await expect(failToRead()).resolves.toStrictEqual({
      status: 503,
      error: "Readings are paused. Your Fables are safe.",
    });
  });

  it.each([
    [429, "rate_limit_error", "Too many plans are being read right now. Wait a minute and try again."],
    [529, "overloaded_error", "Claude is overloaded right now. Try again later."],
    [401, "authentication_error", "Floorfable can't read plans right now. Try again later. Your Fables are safe."],
    [400, "invalid_request_error", "Something went wrong while reading the plan. Try again in a few minutes."],
  ])("answers a %i from the API in our own words", async (status, type, words) => {
    claude.reply = { status, error: { type, message: "invalid x-api-key" } };
    const { error } = await failToRead();

    expect(error).toBe(words);
  });

  it("reads nothing that would need a 51st Fable, but still reads for one of the 50", async () => {
    claude.reply = { text: JSON.stringify(oneRoom) };
    const headers = await newUser("full@example.com");
    const mine = itemAt(await fillAllRoom(headers), 0);
    const theirs = await save(await newUser("someone-else@example.com"));
    const refused = [
      await failToRead({ headers }),
      await failToRead({ headers, again: true }),
      await failToRead({ headers, fable: theirs }),
    ];

    expect(refused.map(({ status }) => status)).toStrictEqual([409, 409, 409]);
    expect(refused[0]?.error).toContain("Delete one");
    expect(claude.requests).toHaveLength(0);

    const { status } = await readPlan({ headers, again: true, fable: mine });

    expect(status).toBe(200);
    expect(claude.requests).toHaveLength(1);
  });

  it("never calls Claude for bad uploads, visitors or requests from other sites", async () => {
    const headers = { cookie };
    const picture = await upload(headers, await readSample());
    const damaged = await upload(headers, new TextEncoder().encode("hello"));
    const responses = [
      await readUpload(headers, "no picture"),
      await readUpload(headers, damaged),
      await readUpload(headers, damaged),
      await readUpload({}, picture),
      await readUpload({ ...headers, "sec-fetch-site": "cross-site" }, picture),
    ];

    expect(responses.map(({ status }) => status)).toStrictEqual([400, 415, 404, 401, 403]);
    expect(claude.requests).toHaveLength(0);
  });
});
