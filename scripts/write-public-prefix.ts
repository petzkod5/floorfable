import { writeFileSync } from "node:fs";

import { publicFingerprint, publicPrefix } from "./public-fingerprint.ts";

const prefix = process.argv.includes("--build") ? publicPrefix(publicFingerprint()) : "";
const source = `export const PUBLIC_PREFIX = ${JSON.stringify(prefix)};\n`;
writeFileSync("src/lib/public-prefix.ts", source);
console.info(prefix === "" ? "Public files keep their own paths." : `Public files are served under ${prefix}.`);
