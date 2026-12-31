import { decodeHTML } from "entities";

import { hasText } from "../has-text.ts";
import { htmlToText } from "../html-text.ts";

const MAX_DESCRIPTION_CHARS = 2000;

export function tidy(text: string | null | undefined): string {
  return spaced(decodeHTML(text ?? ""));
}

export function orNull(text: string | null | undefined): string | null {
  return hasText(text) ? text : null;
}

export function toPlainText(text: string): string {
  return /<[a-z!/]/iu.test(text) ? htmlToText(text) : decodeHTML(text).trim();
}

export function toDescription(text: string): string | null {
  return orNull(spaced(spaced(text).slice(0, MAX_DESCRIPTION_CHARS)));
}

function spaced(text: string): string {
  return text.replaceAll(/[\s\p{Cc}\p{Cs}]+/gu, " ").trim();
}
