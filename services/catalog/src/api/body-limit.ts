const MAX_BODY_BYTES = 16 * 1024;
const MAX_DRAFT_BYTES = 2 * 1024 * 1024 + MAX_BODY_BYTES;

export function bodyLimit(path: string): number {
  return /^\/v1\/models\/jobs\/\d+\/drafts\/?$/u.test(path) ? MAX_DRAFT_BYTES : MAX_BODY_BYTES;
}
