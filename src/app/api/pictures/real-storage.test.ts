import { env } from "node:process";

import { HeadObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { beforeAll, describe, expect, it, vi } from "vitest";

import { itemAt } from "../../../lib/item-at.ts";
import { readStorageSettings } from "../../../server/storage-settings.ts";
import { createBucket } from "../../../server/storage.ts";
import { newUser, tempAccounts } from "../../../test/accounts.ts";
import { readSample } from "../../../test/fables.ts";
import { fakeClaude } from "../../../test/fake-claude.ts";
import { oneRoom } from "../../../test/one-room.ts";
import { deletedFiles, openPicture, picturesOf, send, upload } from "../../../test/pictures.ts";
import { readPicture } from "../../../test/worker.ts";

const { S3_TEST_ENDPOINT: endpoint = "", S3_TEST_ACCESS_KEY = "", S3_TEST_SECRET_KEY = "" } = env;
const MB = 1024 * 1024;
const EMAIL = "keeper@example.com";

const claude = fakeClaude();
tempAccounts();

async function lookFor(key: string) {
  const { bucket, region, accessKeyId, secretAccessKey } = readStorageSettings();
  const credentials = { accessKeyId, secretAccessKey };
  const client = new S3Client({ endpoint, region, credentials, forcePathStyle: true });
  const file = client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
  const size = await file.then(({ ContentLength }) => ContentLength).catch(() => "no file");
  const withoutKey = await fetch(`${endpoint}/${bucket}/${key}`);
  client.destroy();
  return { size, statusWithoutKey: withoutKey.status };
}

describe("a real S3 store", () => {
  beforeAll(() => {
    vi.stubEnv("S3_ENDPOINT", endpoint);
    vi.stubEnv("S3_BUCKET", `floorfable-test-${crypto.randomUUID()}`);
    vi.stubEnv("S3_ACCESS_KEY_ID", S3_TEST_ACCESS_KEY);
    vi.stubEnv("S3_SECRET_ACCESS_KEY", S3_TEST_SECRET_KEY);
  });

  it.skipIf(endpoint === "")("keeps pictures that nobody can open without the key", async () => {
    await createBucket(readStorageSettings());
    await createBucket(readStorageSettings());
    const person = await newUser(EMAIL);
    const plan = await readSample();
    const brokenOff = await send(person, new Uint8Array(3 * MB), 5 * MB);
    const [brokenOffKey = ""] = await deletedFiles();
    const uploaded = await upload(person, plan);
    const { key } = itemAt(await picturesOf(EMAIL), 0);

    expect(brokenOff.status).toBe(400);
    await expect(lookFor(brokenOffKey)).resolves.toStrictEqual({ size: "no file", statusWithoutKey: 403 });
    await expect(lookFor(key)).resolves.toStrictEqual({ size: plan.byteLength, statusWithoutKey: 403 });

    claude.reply = { text: JSON.stringify(oneRoom) };
    const { picture } = await readPicture(person, uploaded);
    const opened = await openPicture(person, picture.id);
    const { size } = await opened.blob();
    const { key: keptKey } = itemAt(await picturesOf(EMAIL), 0);

    await expect(lookFor(keptKey)).resolves.toStrictEqual({ size, statusWithoutKey: 403 });
  });
});
