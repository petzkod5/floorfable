import { findSetting, isDevelopment } from "./env.ts";

const OWN = "'self'";
const NOTHING = "'none'";
const INLINE = "'unsafe-inline'";
const EVAL = "'unsafe-eval'";
const LOCAL_PICTURES = "http://localhost:9000";

export const POLICY_HEADER = "Content-Security-Policy";
export const WEB_ASSEMBLY = "'wasm-unsafe-eval'";

export function contentPolicy(moreScripts: string): string {
  const isLooser = isDevelopment();
  const rules = {
    "default-src": NOTHING,
    "script-src": [OWN, moreScripts, isLooser ? EVAL : ""],
    "style-src": [OWN, isLooser ? INLINE : ""],
    "style-src-attr": INLINE,
    "img-src": [OWN, "blob:", "data:", pictureOrigin()],
    "font-src": OWN,
    "media-src": OWN,
    "connect-src": [OWN, "data:"],
    "worker-src": OWN,
    "manifest-src": OWN,
    "form-action": OWN,
    "base-uri": NOTHING,
    "frame-ancestors": NOTHING,
  };
  return Object.entries(rules)
    .map(([name, sources]) => [name, sources].flat().filter(Boolean).join(" "))
    .join("; ");
}

export function pictureOrigin(): string {
  const address = findSetting("CATALOG_PICTURES_URL") ?? (isDevelopment() ? LOCAL_PICTURES : "");
  return URL.canParse(address) ? new URL(address).origin : "";
}
