import sharp from "sharp";

export function makeGlb(extra: Readonly<Record<string, unknown>> = {}): Buffer {
  const scene = { asset: { version: "2.0" }, meshes: [{ primitives: [] }], buffers: [{ byteLength: 0 }], ...extra };
  const text = JSON.stringify(scene);
  const json = Buffer.from(text.padEnd(Math.ceil(text.length / 4) * 4));
  const header = Buffer.alloc(20);
  header.write("glTF", 0, "latin1");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(header.length + json.length, 8);
  header.writeUInt32LE(json.length, 12);
  header.write("JSON", 16, "latin1");
  return Buffer.concat([header, json]);
}

export async function makeTexture(): Promise<Buffer> {
  return sharp({ create: { width: 64, height: 64, channels: 3, background: "#884422" } })
    .webp()
    .toBuffer();
}
