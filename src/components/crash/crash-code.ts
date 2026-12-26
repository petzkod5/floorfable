const PLACE_IN_CODE = /[\w.~-]+\.js:\d+:\d+/u;

export function crashCode(error: unknown): string {
  const minute = new Date().toISOString().slice(0, 16).replace("T", " ");
  return [placeInLog(error) ?? placeInCode(error), `${minute} UTC`].filter(Boolean).join(", ");
}

function placeInLog(error: unknown): string | null {
  return error instanceof Error && "digest" in error && typeof error.digest === "string" ? error.digest : null;
}

function placeInCode(error: unknown): string | null {
  return error instanceof Error ? (PLACE_IN_CODE.exec(error.stack ?? "")?.[0] ?? null) : null;
}
