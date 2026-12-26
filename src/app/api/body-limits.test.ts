import { describe, expect, it } from "vitest";
import { z } from "zod";

import { readJson, readUpload } from "../../server/requests.ts";
import { POST as signIn } from "./auth/[...all]/route.ts";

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

describe("a huge body that doesn't say how long it is", () => {
  it.each([
    { name: "a sign-in", maxBytes: 8 * 1024, read: signIn },
    { name: "JSON", maxBytes: MB, read: async (request: Request) => readJson(request, z.unknown(), MB) },
    { name: "an upload", maxBytes: 21 * MB, read: async (request: Request) => readUpload(request, "plan") },
  ])("is refused as $name at the limit, and only some of the rest is thrown away", async ({ maxBytes, read }) => {
    const { request, sent } = hugeRequest();
    const answer = z.instanceof(Response).parse(await read(request));

    expect(answer.status).toBe(413);
    expect(sent()).toBeLessThan(maxBytes + MB);
    await expect(answer.json()).resolves.toHaveProperty("error");
    expect(sent()).toBeLessThan(maxBytes + 102 * MB);
  });
});
