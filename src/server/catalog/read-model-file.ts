import type { ModelFile } from "../../lib/store-models.ts";
import { CatalogError } from "./catalog-error.ts";

type Bytes = Uint8Array<ArrayBuffer>;

const MAX_BYTES = 2 * 1024 * 1024;
const TIMEOUT_MS = 20_000;
const GLTF = "glTF";
const GLTF_VERSION = 2;
const GLTF_HEADER = 12;
const RIFF = "RIFF";
const WEBP = "WEBP";
const WORD = 4;
const WEBP_HEADER = 12;
const NOT_COUNTED_IN_RIFF = 8;

export async function readModelFile(address: URL, file: ModelFile["file"]): Promise<Bytes> {
  const bytes = await download(address);
  const isWhole = file === "shape" ? isGltf(bytes) : isWebp(bytes);
  if (!isWhole) {
    throw new CatalogError(`The ${file} of a 3D model isn't the kind of file it should be.`, null);
  }
  return bytes;
}

async function download(address: URL): Promise<Bytes> {
  try {
    const response = await fetch(address, { redirect: "error", signal: AbortSignal.timeout(TIMEOUT_MS) });
    if (!response.ok || !response.body) {
      throw new CatalogError(`The storage of the furniture catalog answered ${response.status}.`, null);
    }
    return await readAtMost(response.body, MAX_BYTES);
  } catch (error) {
    if (error instanceof CatalogError) {
      throw error;
    }
    throw new CatalogError("The storage of the furniture catalog couldn't be reached.", null);
  }
}

async function readAtMost(body: ReadableStream<Uint8Array>, most: number): Promise<Bytes> {
  const bytes = new Uint8Array(most);
  let length = 0;
  for await (const chunk of body) {
    if (length + chunk.byteLength > most) {
      throw new CatalogError("A file of a 3D model is over 2 MB.", null);
    }
    bytes.set(chunk, length);
    length += chunk.byteLength;
  }
  return bytes.slice(0, length);
}

function isGltf(bytes: Bytes): boolean {
  if (bytes.byteLength < GLTF_HEADER) {
    return false;
  }
  const header = new DataView(bytes.buffer);
  return (
    wordAt(bytes, 0) === GLTF &&
    header.getUint32(4, true) === GLTF_VERSION &&
    header.getUint32(8, true) === bytes.byteLength
  );
}

function isWebp(bytes: Bytes): boolean {
  if (bytes.byteLength < WEBP_HEADER) {
    return false;
  }
  const header = new DataView(bytes.buffer);
  const length = header.getUint32(4, true) + NOT_COUNTED_IN_RIFF;
  return wordAt(bytes, 0) === RIFF && wordAt(bytes, 8) === WEBP && length <= bytes.byteLength;
}

function wordAt(bytes: Bytes, start: number): string {
  return new TextDecoder("latin1").decode(bytes.subarray(start, start + WORD));
}
