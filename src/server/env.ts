import path from "node:path";

import { hasText } from "../lib/has-text.ts";

export function readingsFolder(): string {
  return process.env["FLOORFABLE_CACHE_DIR"] ?? path.join(process.cwd(), ".cache", "readings");
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === "production";
}

export function isDevelopment(): boolean {
  return process.env.NODE_ENV === "development";
}

export function findSetting(name: string): string | null {
  const value = process.env[name];
  return hasText(value) ? value : null;
}

export function requireSetting(name: string): string {
  const value = findSetting(name);
  if (value === null) {
    throw new Error(`${name} isn't set. See .env.example.`);
  }
  return value;
}

export function findAddress(name: string): string | null {
  const address = findSetting(name);
  if (address !== null && !/^https?:$/u.test(URL.parse(address)?.protocol ?? "")) {
    throw new Error(`${name} takes an address that starts with https:// or http://.`);
  }
  return address;
}

export function findList(name: string): string[] {
  const entries = (findSetting(name) ?? "").split(",").map((entry) => entry.trim());
  return entries.filter((entry) => hasText(entry));
}
