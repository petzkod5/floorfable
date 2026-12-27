import { once } from "node:events";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Server } from "node:net";
import { buffer } from "node:stream/consumers";

import { afterAll, beforeAll, vi } from "vitest";

type FakeStorage = {
  files: Map<string, Buffer>;
  problem: "away" | "full" | "forgets" | null;
  whileStored: ((key: string) => Promise<void>) | null;
  whileOpened: ((key: string) => Promise<unknown>) | null;
};

const BUCKET = "test-pictures";

export function fakeStorage(): FakeStorage {
  const storage: FakeStorage = { files: new Map(), problem: null, whileStored: null, whileOpened: null };
  const server = createServer((request, response) => {
    void answer(storage, request, response);
  });

  beforeAll(async () => {
    server.listen(0, "127.0.0.1");
    await once(server, "listening");
    vi.stubEnv("S3_ENDPOINT", `http://127.0.0.1:${portOf(server)}`);
    vi.stubEnv("S3_BUCKET", BUCKET);
    vi.stubEnv("S3_ACCESS_KEY_ID", "test-key");
    vi.stubEnv("S3_SECRET_ACCESS_KEY", "test-secret");
  });

  afterAll(() => {
    server.close();
    server.closeAllConnections();
  });

  return storage;
}

async function answer(storage: FakeStorage, request: IncomingMessage, response: ServerResponse): Promise<void> {
  const key = new URL(request.url ?? "", "http://storage").pathname.replace(`/${BUCKET}/`, "");
  if (storage.problem === "away") {
    request.socket.destroy();
    return;
  }
  if (storage.problem === "full") {
    response.writeHead(507).end();
    return;
  }
  if (request.method === "PUT") {
    await store(storage, key, request);
    response.writeHead(storage.problem === "forgets" ? 500 : 200).end();
    return;
  }
  if (request.method === "DELETE") {
    storage.files.delete(key);
    response.writeHead(204).end();
    return;
  }
  if (request.method === "HEAD") {
    response.writeHead(200).end();
    return;
  }
  await storage.whileOpened?.(key);
  const file = storage.files.get(key);
  response.writeHead(file ? 200 : 404).end(file);
}

async function store(storage: FakeStorage, key: string, request: IncomingMessage): Promise<void> {
  const file = await buffer(request).catch(() => null);
  if (file && storage.problem === null) {
    await storage.whileStored?.(key);
    storage.files.set(key, file);
  }
}

export function portOf(server: Server): number {
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("The fake storage isn't listening on a port.");
  }
  return address.port;
}
