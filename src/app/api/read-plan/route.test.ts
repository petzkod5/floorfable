import { readFile } from "node:fs/promises";

import { beforeAll, describe, expect, it } from "vitest";

import { errorReplySchema, readPlanReplySchema } from "../../../lib/api-replies.ts";
import { itemAt } from "../../../lib/item-at.ts";
import { SAMPLE_IMAGE } from "../../../lib/sample.ts";
import { db } from "../../../server/db.ts";
import { saveSignIn } from "../../../server/settings.ts";
import { newUser, tempAccounts } from "../../../test/accounts.ts";
import { save, fillAllRoom } from "../../../test/fables.ts";
import { fakeClaude } from "../../../test/fake-claude.ts";
import type { FakeError } from "../../../test/fake-claude.ts";
import { oneRoom } from "../../../test/one-room.ts";
import { POST } from "./route.ts";

const claude = fakeClaude();
tempAccounts();

let cookie = "";

type UploadOptions = { headers?: Record<string, string>; again?: boolean; fable?: string };

async function post(file: File | null, { headers = {}, again = false, fable }: UploadOptions = {}) {
  const body = new FormData();
  if (fable !== undefined) {
    body.set("fable", fable);
  }
  if (again) {
    body.set("again", "yes");
  }
  if (file) {
    body.set("plan", file);
  }
  return POST(new Request("http://localhost/api/read-plan", { method: "POST", body, headers: { cookie, ...headers } }));
}

async function sampleFile() {
  const picture = await readFile(`public${SAMPLE_IMAGE.src}`);
  return new File([new Uint8Array(picture)], "plan.png", { type: "image/png" });
}

async function upload(options?: UploadOptions) {
  const response = await post(await sampleFile(), options);
  const { plan, image } = readPlanReplySchema.parse(await response.json());
  return { status: response.status, plan, image };
}

async function uploadAndFail(file: File | null, options?: UploadOptions) {
  const response = await post(file, options);
  const { error } = errorReplySchema.parse(await response.json());
  return { status: response.status, error };
}

describe("POST /api/read-plan", () => {
  beforeAll(async () => {
    ({ cookie } = await newUser("reader@example.com"));
  });

  it("returns the plan with positions on the whole picture", async () => {
    claude.reply = { text: JSON.stringify(oneRoom) };
    const { status, plan, image } = await upload();

    expect(status).toBe(200);
    expect(image).toStrictEqual({ width: 1500, height: 1160 });

    const { x, y } = itemAt(plan.walls, 0).start;

    expect(x).toBeGreaterThan(20);
    expect(plan.walls[0]).toStrictEqual({ start: { x, y }, end: { x: x + 400, y }, thickness: 20, exterior: true });
    expect(plan.openings.map(({ kind }) => kind)).toStrictEqual(["door", "window"]);
    expect(plan.rooms[0]?.corners[2]).toStrictEqual({ x: x + 400, y: y + 300 });
    expect(plan.stairs).toStrictEqual([
      {
        way: "up",
        width: 60,
        path: [
          { x: x + 290, y: y + 250 },
          { x: x + 290, y: y + 50 },
        ],
      },
    ]);
  });

  it("pays for the same picture only once, unless asked to read it again", async () => {
    claude.reply = { text: JSON.stringify(oneRoom) };
    const first = await upload();

    await expect(upload()).resolves.toStrictEqual(first);
    expect(claude.requests).toHaveLength(1);

    await upload({ again: true });

    expect(claude.requests.map(({ model }) => model)).toStrictEqual(["claude-sonnet-5-6", "claude-opus-5-6"]);
  });

  it("takes one more careful look when doors and windows match no wall", async () => {
    claude.reply = { text: JSON.stringify({ ...oneRoom, doors: [[100, 150, 190, 150]] }) };
    const { status } = await upload();

    expect(status).toBe(200);
    expect(claude.requests.map(({ model }) => model)).toStrictEqual(["claude-sonnet-5-6", "claude-opus-5-6"]);
  });

  it("finishes a plan when sign-in is turned off meanwhile, but asks Claude nothing more", async () => {
    const database = await db();
    claude.reply = { text: JSON.stringify({ ...oneRoom, doors: [[100, 150, 190, 150]] }) };
    claude.whileAsked = () => saveSignIn(database, "off");
    const { status } = await upload();
    const next = await uploadAndFail(await sampleFile());
    saveSignIn(database, "on");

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
    const { plan } = await upload();

    expect(plan.problem).toBe("This is a photo of a cat.");
    expect(claude.requests).toHaveLength(1);
  });

  it("doesn't save readings that failed", async () => {
    claude.reply = { stop: "refusal" };
    await uploadAndFail(await sampleFile());
    claude.reply = { text: JSON.stringify(oneRoom) };
    const { status } = await upload();

    expect(status).toBe(200);
  });

  it("asks once more when the output doesn't fit the schema, then gives up", async () => {
    claude.reply = { stop: "schema_enforcement_failed", text: "{}" };
    const result = await uploadAndFail(await sampleFile());

    expect(claude.requests).toHaveLength(2);
    expect(result).toStrictEqual({ status: 503, error: "The plan came back incomplete. Try again." });
  });

  it.each([
    [{ stop: "refusal" }, 422, "declined"],
    [{ stop: "max_tokens", text: '{"problem": nu' }, 422, "too detailed"],
  ])("explains the problem for %o", async (next, status, words) => {
    claude.reply = next;
    const result = await uploadAndFail(await sampleFile());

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

    await expect(uploadAndFail(await sampleFile())).resolves.toStrictEqual({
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
    const { error } = await uploadAndFail(await sampleFile());

    expect(error).toBe(words);
  });

  it("reads nothing that would need a 51st Fable, but still reads for one of the 50", async () => {
    claude.reply = { text: JSON.stringify(oneRoom) };
    const headers = await newUser("full@example.com");
    const mine = itemAt(await fillAllRoom(headers), 0);
    const theirs = await save(await newUser("someone-else@example.com"));
    const refused = [
      await uploadAndFail(await sampleFile(), { headers }),
      await uploadAndFail(await sampleFile(), { headers, again: true }),
      await uploadAndFail(await sampleFile(), { headers, fable: theirs }),
    ];

    expect(refused.map(({ status }) => status)).toStrictEqual([409, 409, 409]);
    expect(refused[0]?.error).toContain("Delete one");
    expect(claude.requests).toHaveLength(0);

    const { status } = await upload({ headers, again: true, fable: mine });

    expect(status).toBe(200);
    expect(claude.requests).toHaveLength(1);
  });

  it("never calls Claude for bad uploads, visitors or requests from other sites", async () => {
    const missing = await uploadAndFail(null);
    const unreadable = await uploadAndFail(new File(["hello"], "plan.png", { type: "image/png" }));
    const signedOut = await uploadAndFail(await sampleFile(), { headers: { cookie: "" } });
    const crossSite = await uploadAndFail(await sampleFile(), { headers: { "sec-fetch-site": "cross-site" } });

    expect([missing.status, unreadable.status, signedOut.status, crossSite.status]).toStrictEqual([400, 415, 401, 403]);
    expect(claude.requests).toHaveLength(0);
  });
});
