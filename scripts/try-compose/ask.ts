import { requireSetting } from "../../src/server/env.ts";

export type Visitor = Record<string, string>;

export async function ask(place: string, options: RequestInit = {}): Promise<Response> {
  const response = await fetch(new URL(place, requireSetting("BETTER_AUTH_URL")), { redirect: "manual", ...options });
  if (response.status >= 400) {
    throw new Error(`${options.method ?? "GET"} ${place} answered ${response.status}: ${await response.text()}`);
  }
  return response;
}
