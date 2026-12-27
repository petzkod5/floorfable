import { once } from "node:events";
import { createServer } from "node:http";
import type { IncomingMessage, Server, ServerResponse } from "node:http";
import { text } from "node:stream/consumers";

import { afterAll, beforeAll, beforeEach, vi } from "vitest";
import { z } from "zod";

import { toEventStream } from "./claude-stream.ts";
import type { StreamedReply } from "./claude-stream.ts";

const contentBlockSchema = z.object({
  type: z.string(),
  text: z.string().optional(),
  source: z.object({ media_type: z.string() }).optional(),
  tool_use_id: z.string().optional(),
  is_error: z.boolean().optional(),
});
const systemBlockSchema = z.object({ cache_control: z.object({ type: z.string() }) });
const messageSchema = z.object({ content: z.array(contentBlockSchema) });

const sentRequestSchema = z.object({
  model: z.string(),
  max_tokens: z.number(),
  system: z.array(systemBlockSchema),
  messages: z.array(messageSchema),
  output_config: z.object({ format: z.object({ type: z.string() }).optional() }),
  tools: z.array(z.object({ name: z.string() })).optional(),
});

type SentRequest = z.infer<typeof sentRequestSchema>;
export type FakeError = { type: string; message: string; details?: { error_code: string } };
type FakeReply = StreamedReply & { status?: number; error?: FakeError; damaged?: string };
export type FakeClaude = { requests: SentRequest[]; reply: FakeReply; whileAsked: (() => Promise<void> | void) | null };

export function fakeClaude(): FakeClaude {
  const claude: FakeClaude = { requests: [], reply: {}, whileAsked: null };
  const api = createServer((request, response) => {
    void answer(claude, request, response);
  });

  beforeAll(async () => {
    api.listen(0, "127.0.0.1");
    await once(api, "listening");
    vi.stubEnv("ANTHROPIC_BASE_URL", `http://127.0.0.1:${portOf(api)}`);
    vi.stubEnv("ANTHROPIC_API_KEY", "test-key");
    vi.spyOn(console, "error").mockReturnValue();
    vi.spyOn(console, "info").mockReturnValue();
  });

  beforeEach(() => {
    claude.requests = [];
    claude.reply = {};
    claude.whileAsked = null;
  });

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
    response.end(streamOf(claude.reply));
  } else {
    response.writeHead(status, { "content-type": "application/json" });
    response.end(JSON.stringify({ type: "error", error }));
  }
}

function streamOf({ damaged, ...reply }: FakeReply): string {
  return damaged === undefined ? toEventStream(reply) : `event: content_block_delta\ndata: ${damaged}\n\n`;
}

function portOf(server: Server): number {
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("The fake Claude server isn't listening on a port.");
  }
  return address.port;
}
