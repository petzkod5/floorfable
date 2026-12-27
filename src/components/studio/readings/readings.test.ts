import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import type { ReadingProblem } from "../../../lib/readings.ts";
import type { OpenDocument } from "../document.ts";
import { findFloorsInFile } from "../find-floors-in-file.ts";

vi.mock(import("../document.ts"), async (load) => {
  const page = { overview: vi.fn<() => Promise<Blob>>(), cut: vi.fn<() => Promise<Blob>>() };
  page.overview.mockResolvedValue(new Blob(["page"]));
  const opened = { picture: new Blob(["whole"]), pages: [page], pageCount: 1, close: vi.fn<() => void>() };
  return { ...(await load()), openDocument: vi.fn<() => Promise<OpenDocument>>().mockResolvedValue(opened) };
});

type Task = { state: string; problem: ReadingProblem | null };

const started: string[] = [];
const cancelled: string[] = [];
let starts: (() => Response)[] = [];
let lostCancels = 0;
let task: Task = { state: "waiting", problem: null };

const startSchema = z.object({ id: z.string() });

async function answer(address: string, init: RequestInit): Promise<Response> {
  init.signal?.throwIfAborted();
  if (init.method === "POST") {
    return address === "/api/pictures" ? Response.json({ id: crypto.randomUUID() }) : takeStart(init);
  }
  if (init.method === "DELETE") {
    cancelled.push(address.replace("/api/readings/", ""));
    return cancelled.length <= lostCancels ? loseReply() : new Response(null, { status: 204 });
  }
  return Response.json({ tasks: [{ position: 0, ...task }], homesAhead: 0, isPaused: false });
}

async function takeStart({ body = null }: RequestInit): Promise<Response> {
  const { id } = startSchema.parse(await new Response(body).json());
  started.push(id);
  const reply = starts.shift();
  return reply ? reply() : Response.json({});
}

function loseReply(): never {
  throw new TypeError("Failed to fetch");
}

function sayTooMany(): Response {
  return Response.json({ error: "You already have 3 plans being read." }, { status: 429 });
}

async function search(signal = new AbortController().signal) {
  const reader = { ownerId: "me", signal, tell: () => null, onSignedOut: () => null };
  const outcome = Promise.allSettled([findFloorsInFile(new File([], "plan.png"), reader)]);
  const giveTime = setInterval(() => {
    vi.advanceTimersByTime(1000);
  }, 1);
  const [{ status }] = await outcome;
  clearInterval(giveTime);
  return status;
}

describe("a search that the browser follows", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "performance"] });
    vi.stubGlobal("fetch", answer);
    vi.stubGlobal("document", { hidden: false });
    started.length = 0;
    cancelled.length = 0;
    starts = [];
    lostCancels = 0;
    task = { state: "waiting", problem: null };
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it("leads to reading the whole picture only if the picture was the problem", async () => {
    const problems = ["declined", "too-detailed", "bad-answer", "busy", "spend-limit", "interrupted"] as const;
    const outcomes = await Array.fromAsync(problems, async (problem) => {
      task = { state: "failed", problem };
      return search();
    });

    expect(outcomes).toStrictEqual(["fulfilled", "fulfilled", "fulfilled", "rejected", "rejected", "rejected"]);
  });

  it("is started again under the same id while nothing answers or others are read first", async () => {
    starts = [loseReply, sayTooMany];
    task = { state: "failed", problem: "declined" };
    await search();

    expect(started).toHaveLength(3);
    expect(new Set(started).size).toBe(1);
  });

  it("is cancelled on the server too, however long that takes and also if nobody knows whether it started", async () => {
    const controller = new AbortController();
    starts = [loseReply];
    lostCancels = 10;
    const searching = search(controller.signal);
    await vi.waitFor(() => expect(started).toHaveLength(1), { interval: 1, timeout: 20_000 });
    controller.abort();

    await expect(searching).resolves.toBe("rejected");

    await vi.waitFor(
      () => {
        vi.advanceTimersByTime(1000);

        expect(cancelled).toHaveLength(11);
      },
      { interval: 1, timeout: 20_000 },
    );

    expect(new Set(cancelled)).toStrictEqual(new Set(started));
  });
});
