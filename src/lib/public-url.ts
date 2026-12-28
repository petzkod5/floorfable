import { PUBLIC_PREFIX } from "./public-prefix.ts";

export function publicUrl(file: string): string {
  return `${PUBLIC_PREFIX}${file}`;
}
