import { describe, expect, it } from "vitest";
import { z } from "zod";

import { readJson } from "../../server/requests.ts";
import { newUser, tempAccounts } from "../../test/accounts.ts";
import { bearer, connect } from "../../test/apps.ts";
import { POST as signIn } from "./auth/[...all]/route.ts";
import { POST as callMcp } from "./mcp/route.ts";

tempAccounts();

const MB = 1024 * 1024;
const CHUNK = new Uint8Array(64 * 1024);

function hugeRequest() {
  let sentBytes = 0;
  const body = new ReadableStream({
    pull: (controller) => {
      if (sentBytes > 150 * MB) {
        controller.close();
        return;
      }
      sentBytes += CHUNK.length;
      controller.enqueue(CHUNK);
    },
  });
  const headers = { "content-type": "multipart/form-data; boundary=x" };
  const huge = { method: "POST", body, headers, duplex: "half" };
  return { request: new Request("http://localhost/api", huge), sent: () => sentBytes };
}

async function callAsApp(request: Request): Promise<Response> {
  const { token } = await connect(await newUser("huge@example.com"));
  request.headers.set("authorization", bearer(token)["authorization"] ?? "");
  return callMcp(request);
}

describe("a huge body that doesn't say how long it is", () => {
  it.each([
    { name: "a sign-in", maxBytes: 8 * 1024, read: signIn },
    { name: "a call of an app", maxBytes: 256 * 1024, read: callAsApp },
    { name: "JSON", maxBytes: MB, read: async (request: Request) => readJson(request, z.unknown(), MB) },
  ])("is refused as $name at the limit, and only some of the rest is thrown away", async ({ maxBytes, read }) => {
    const { request, sent } = hugeRequest();
    const answer = z.instanceof(Response).parse(await read(request));

    expect(answer.status).toBe(413);
    expect(sent()).toBeLessThan(maxBytes + MB);
    await expect(answer.json()).resolves.toHaveProperty("error");
    expect(sent()).toBeLessThan(maxBytes + 102 * MB);
  });
});
