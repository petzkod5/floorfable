import { hasText } from "./has-text.ts";

export const MAX_RETURN_ADDRESS = 1000;

export type SearchParam = string | string[] | undefined;

const ACCOUNT_PAGES = /^\/(?:login|signup|forgot-password|reset-password)(?:\/|\?|#|$)/u;
const CONTROL_CHARACTER = /\p{Cc}/u;

export function firstValue(value: SearchParam): string | null {
  const first = Array.isArray(value) ? value[0] : value;
  return hasText(first) ? first : null;
}

export function safeNext(value: SearchParam): string {
  const next = firstValue(value);
  return next !== null && isOnThisSite(next) && !ACCOUNT_PAGES.test(next) && isShortEnough(next) ? next : "/";
}

export function withNext(page: string, next: string): string {
  return next === "/" ? page : `${page}${page.includes("?") ? "&" : "?"}next=${encodeURIComponent(next)}`;
}

function isShortEnough(next: string): boolean {
  return withNext("/login", next).length <= MAX_RETURN_ADDRESS;
}

function isOnThisSite(address: string): boolean {
  return (
    address.startsWith("/") && !address.startsWith("//") && !address.includes("\\") && !CONTROL_CHARACTER.test(address)
  );
}
