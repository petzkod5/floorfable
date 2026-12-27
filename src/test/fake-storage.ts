import { once } from "node:events";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Server } from "node:net";
import { buffer } from "node:stream/consumers";

import { afterAll, beforeAll, vi } from "vitest";

type FakeStorage = {
  files: Map<string, Buffer>;
  problem: "away" | "full" | "forgets" | "cuts-off" | null;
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
  const { pathname, searchParams } = new URL(request.url ?? "", "http://storage");
  const key = decodeURIComponent(pathname).replace(`/${BUCKET}/`, "");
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
  const file = searchParams.has("list-type")
    ? list(storage, key, searchParams.get("prefix"))
    : await open(storage, key);
  response.writeHead(file === undefined ? 404 : 200).end(file);
}

async function open(storage: FakeStorage, key: string): Promise<Buffer | undefined> {
  await storage.whileOpened?.(key);
  return storage.files.get(key);
}

function list({ files }: FakeStorage, folder: string, prefix: string | null): string {
  const listed = [...files].flatMap(([name, { byteLength }]) => {
    const isMine = name.startsWith("/") ? name.startsWith(folder + (prefix ?? "")) : folder === "";
    return isMine ? `<Contents><Key>${name.replace(folder, "")}</Key><Size>${byteLength}</Size></Contents>` : [];
  });
  return `<ListBucketResult><IsTruncated>false</IsTruncated>${listed.join("")}</ListBucketResult>`;
}

async function store(storage: FakeStorage, key: string, request: IncomingMessage): Promise<void> {
  const file = await buffer(request).catch(() => null);
  if (file && (storage.problem === null || isCutOff(storage))) {
    await storage.whileStored?.(key);
    storage.files.set(key, isCutOff(storage) ? file.subarray(1) : file);
  }
}

function isCutOff({ problem }: FakeStorage): boolean {
  return problem === "cuts-off";
}

export function portOf(server: Server): number {
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("The fake storage isn't listening on a port.");
  }
  return address.port;
}
