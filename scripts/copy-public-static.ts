import { cpSync, mkdirSync } from "node:fs";

import { publicFingerprint } from "./public-fingerprint.ts";

const destination = `.next/static/public/${publicFingerprint()}`;
mkdirSync(destination, { recursive: true });
cpSync("public", destination, { recursive: true });
console.info(`Copied public to ${destination}.`);
