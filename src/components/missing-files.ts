const MISSING_FILE = "ChunkLoadError";

export const RELOAD_FOR_FILES =
  "Part of Floorfable couldn't be loaded. There may be a newer version. Reload the page to go on.";

export function isMissingFile(error: unknown): boolean {
  return error instanceof Error && error.name === MISSING_FILE;
}
