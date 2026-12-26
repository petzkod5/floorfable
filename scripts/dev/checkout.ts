import { createHash } from "node:crypto";
import { realpathSync } from "node:fs";
import path from "node:path";

const LABEL_LENGTH = 40;
const CODE_LENGTH = 10;

export function nameCheckout(): string {
  const folder = realpathSync(path.join(import.meta.dirname, "../.."));
  const label = path
    .basename(folder)
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/gu, "-");
  const code = createHash("sha256").update(folder).digest("hex");
  return `dev-${label.slice(0, LABEL_LENGTH)}-${code.slice(0, CODE_LENGTH)}`;
}
