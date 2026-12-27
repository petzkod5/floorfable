import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { tmpdir } from "node:os";
import path from "node:path";
import { text } from "node:stream/consumers";

import { afterAll, afterEach, beforeAll, beforeEach, vi } from "vitest";
import { z } from "zod";

const contentBlockSchema = z.object({
  type: z.string(),
  text: z.string().optional(),
  source: z.object({ media_type: z.string() }).optional(),
});
const systemBlockSchema = z.object({ cache_control: z.object({ type: z.string() }) });
const messageSchema = z.object({ content: z.array(contentBlockSchema) });

const sentRequestSchema = z.object({
  model: z.string(),
  system: z.array(systemBlockSchema),
  messages: z.array(messageSchema),
  output_config: z.object({ format: z.object({ type: z.string() }) }),
});

type SentRequest = z.infer<typeof sentRequestSchema>;
export type FakeError = { type: string; message: string; details?: { error_code: string } };
type FakeReply = {
  status?: number;
  error?: FakeError;
  text?: string;
  stop?: string;
  damaged?: string;
  declinedFirst?: { category: string; output_tokens: number };
};
type BlockEvent = { type: string; index: number; content_block?: object };
type FakeClaude = { requests: SentRequest[]; reply: FakeReply; whileAsked: (() => Promise<void> | void) | null };

export function fakeClaude(): FakeClaude {
  const claude: FakeClaude = { requests: [], reply: {}, whileAsked: null };
  const api = createServer((request, response) => {
    void answer(claude, request, response);
  });
  let cacheFolder = "";

  beforeAll(async () => {
    api.listen(0, "127.0.0.1");
    await once(api, "listening");
    vi.stubEnv("ANTHROPIC_BASE_URL", `http://127.0.0.1:${portOf(api)}`);
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
    vi.spyOn(console, "error").mockReturnValue();
    vi.spyOn(console, "info").mockReturnValue();
  });

  beforeEach(async () => {
    cacheFolder = await mkdtemp(path.join(tmpdir(), "floorfable-"));
    vi.stubEnv("FLOORFABLE_CACHE_DIR", cacheFolder);
    claude.requests = [];
    claude.reply = {};
    claude.whileAsked = null;
  });

  afterEach(async () => rm(cacheFolder, { recursive: true }));

  afterAll(() => {
    api.close();
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
  });

  return claude;
}

export function willSay(claude: FakeClaude, ...replies: object[]): void {
  claude.requests = [];
  claude.whileAsked = () => {
    claude.reply = { text: JSON.stringify(replies[claude.requests.length - 1] ?? replies.at(-1)) };
  };
}

export function holdClaude(claude: FakeClaude): { isAsked: Promise<null>; goOn: () => void } {
  const asked = Promise.withResolvers<null>();
  const mayGoOn = Promise.withResolvers<null>();
  claude.whileAsked = async () => {
    asked.resolve(null);
    await mayGoOn.promise;
  };
  return { isAsked: asked.promise, goOn: () => mayGoOn.resolve(null) };
}

async function answer(claude: FakeClaude, request: IncomingMessage, response: ServerResponse): Promise<void> {
  const body = await text(request);
  claude.requests.push(sentRequestSchema.parse(JSON.parse(body)));
  await claude.whileAsked?.();
  const { status, error } = claude.reply;
  if (status === undefined) {
    response.writeHead(200, { "content-type": "text/event-stream" });
    response.end(toEventStream(claude.reply));
  } else {
    response.writeHead(status, { "content-type": "application/json" });
    response.end(JSON.stringify({ type: "error", error }));
  }
}

function toEventStream({ text: reply = "", stop = "end_turn", damaged, declinedFirst }: FakeReply): string {
  if (damaged !== undefined) {
    return `event: content_block_delta\ndata: ${damaged}\n\n`;
  }
  const usage = { input_tokens: 10, output_tokens: 20 };
  const message = {
    id: "msg_1",
    type: "message",
    role: "assistant",
    model: "claude-opus-5-6",
    content: [],
    stop_reason: null,
    stop_sequence: null,
    usage,
  };
  const index = declinedFirst ? 1 : 0;
  const events = [
    { type: "message_start", message },
    ...(declinedFirst ? handOn(declinedFirst.category) : []),
    { type: "content_block_start", index, content_block: { type: "text", text: "" } },
    { type: "content_block_delta", index, delta: { type: "text_delta", text: reply } },
    { type: "content_block_stop", index },
    {
      type: "message_delta",
      delta: { stop_reason: stop, stop_sequence: null },
      usage: { ...usage, iterations: declinedFirst ? attemptsAfter(declinedFirst.output_tokens, usage) : null },
    },
    { type: "message_stop" },
  ];
  return events.map((event) => `event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`).join("");
}

function handOn(category: string): BlockEvent[] {
  const block = {
    type: "fallback",
    from: { model: "claude-sonnet-5-6" },
    to: { model: "claude-opus-5-6" },
    trigger: { type: "refusal", category },
  };
  return [
    { type: "content_block_start", index: 0, content_block: block },
    { type: "content_block_stop", index: 0 },
  ];
}

function attemptsAfter(written: number, usage: object): object[] {
  return [
    { type: "message", model: "claude-sonnet-5-6", input_tokens: 1000, output_tokens: written },
    { type: "fallback_message", model: "claude-opus-5-6", ...usage },
  ];
}

function portOf(server: Server): number {
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("The fake Claude server isn't listening on a port.");
  }
  return address.port;
}
