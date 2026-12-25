import { createHash } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";

import { DENOISER_URL } from "../src/lib/denoiser-weights.ts";

const SOURCE =
  "https://media.githubusercontent.com/media/RenderKit/oidn-weights/28883d1769d5930e13cf7f1676dd852bd81ed9e7/rt_hdr_alb_nrm.tza";
const FINGERPRINT = "e586ef2ff48d7fbb7611986405220ed8fc5c13ca79bfc40be4dc742fbf959e1a";
const TARGET = new URL(`../public${DENOISER_URL}`, import.meta.url);

const response = await fetch(SOURCE);
if (!response.ok) {
  throw new Error(`${SOURCE} answered ${response.status}.`);
}
const weights = Buffer.from(await response.arrayBuffer());
if (createHash("sha256").update(weights).digest("hex") !== FINGERPRINT) {
  throw new Error("The denoiser isn't the one we expected.");
}
const file = `${JSON.stringify({ weights: weights.toString("base64") }, null, 2)}\n`;

await mkdir(new URL(".", TARGET), { recursive: true });
await writeFile(TARGET, file);
console.info(`public${DENOISER_URL}  ${(file.length / 1024).toFixed(0)} KB`);
