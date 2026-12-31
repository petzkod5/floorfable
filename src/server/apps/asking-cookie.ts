import { findSiteAddress } from "../auth-address.ts";
import { findCookie } from "../cookies.ts";

const COOKIE = "floorfable-connect";
const COOKIE_SECONDS = 60 * 60;
const LONGEST_COOKIE = 3500;
const ONLY_FOR_SIGNING_IN = new Set(["sig", "exp", "max_age"]);
const SIGN_IN_PROMPTS = new Set(["", "login", "create", "select_account"]);

export function rememberAsking(signedQuery: URLSearchParams): string | null {
  const query = new URLSearchParams([...signedQuery].filter(([name]) => !isOnlyForSigningIn(name)));
  const prompts = (query.get("prompt") ?? "").split(" ").filter((prompt) => !SIGN_IN_PROMPTS.has(prompt));
  query.delete("prompt");
  if (prompts.length > 0) {
    query.set("prompt", prompts.join(" "));
  }
  const value = encodeURIComponent(query.toString());
  return value.length > LONGEST_COOKIE ? null : cookieOf(value, COOKIE_SECONDS);
}

export function forgetAsking(): string {
  return cookieOf("", 0);
}

export function findAsking(headers: Headers): URLSearchParams | null {
  const value = findCookie(headers, COOKIE) ?? "";
  try {
    return value === "" ? null : new URLSearchParams(decodeURIComponent(value));
  } catch {
    return null;
  }
}

function isOnlyForSigningIn(name: string): boolean {
  return ONLY_FOR_SIGNING_IN.has(name) || name.startsWith("ba_");
}

function cookieOf(value: string, seconds: number): string {
  const secure = findSiteAddress()?.protocol === "https:" ? "; Secure" : "";
  return `${COOKIE}=${value}; Max-Age=${seconds}; Path=/connect; HttpOnly; SameSite=Lax${secure}`;
}
