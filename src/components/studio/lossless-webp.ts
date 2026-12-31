const FILE_HEADER_BYTES = 12;
const CHUNK_HEADER_BYTES = 8;
const NAME_BYTES = 4;
const LOSSLESS_PIXELS = "VP8L";

export async function keepLosslessPixels(webp: Blob): Promise<Blob | null> {
  const bytes = new DataView(await webp.arrayBuffer());
  if (webp.type !== "image/webp") {
    return null;
  }
  let start = FILE_HEADER_BYTES;
  while (start + CHUNK_HEADER_BYTES <= bytes.byteLength) {
    const size = bytes.getUint32(start + NAME_BYTES, true);
    const end = start + CHUNK_HEADER_BYTES + size + (size % 2);
    if (readName(bytes, start) === LOSSLESS_PIXELS) {
      return wrapPixels(webp.slice(start, end));
    }
    start = end;
  }
  return null;
}

function readName(bytes: DataView, start: number): string {
  return new TextDecoder().decode(new Uint8Array(bytes.buffer, start, NAME_BYTES));
}

function wrapPixels(pixels: Blob): Blob {
  const size = new DataView(new ArrayBuffer(NAME_BYTES));
  size.setUint32(0, NAME_BYTES + pixels.size, true);
  return new Blob(["RIFF", size, "WEBP", pixels], { type: "image/webp" });
}
