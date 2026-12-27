import { createMcpHandler } from "@modelcontextprotocol/server";

import { BUSY } from "../../../lib/auth-messages.ts";
import { readCapped } from "../../../server/capped-body.ts";
import { failBusy } from "../../../server/fable-replies.ts";
import { admitApp } from "../../../server/mcp/admit-app.ts";
import { makeServer } from "../../../server/mcp/make-server.ts";
import type { Caller } from "../../../server/mcp/tool.ts";
import { fail, parseJson, TOO_MUCH } from "../../../server/requests.ts";
import { takeTurn } from "../../../server/turns.ts";

export const runtime = "nodejs";

const MAX_BYTES = 256 * 1024;
const MOST_AT_ONCE = 3;

export async function POST(request: Request): Promise<Response> {
  const caller = await admitApp(request);
  if (caller instanceof Response) {
    return caller;
  }
  const text = await readCapped(request, { maxBytes: MAX_BYTES, refusal: fail(413, TOO_MUCH) }, async (body) =>
    body.text(),
  );
  if (text instanceof Response) {
    return text;
  }
  const message = parseJson(text);
  if (typeof message !== "object" || message === null || Array.isArray(message)) {
    return fail(400, "Send one JSON-RPC message at a time.");
  }
  const answer = await takeTurn(`apps of ${caller.user.id}`, async () => serve(request, message, caller), MOST_AT_ONCE);
  return answer === BUSY ? failBusy() : answer;
}

async function serve({ url, headers, signal }: Request, message: object, caller: Caller): Promise<Response> {
  const handler = createMcpHandler(() => makeServer(caller), {
    maxSubscriptions: 0,
    onerror: ({ name }) => console.error(`An app sent something that wasn't understood: ${name}`),
  });
  const answer = await handler.fetch(new Request(url, { method: "POST", headers, signal }), { parsedBody: message });
  return new Response(await answer.text(), answer);
}
