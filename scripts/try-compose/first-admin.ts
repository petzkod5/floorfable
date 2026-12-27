import { z } from "zod";

import { requireSetting } from "../../src/server/env.ts";

const redirectSchema = z.object({ url: z.string() });

export async function ask(place: string, options: RequestInit = {}): Promise<Response> {
  const response = await fetch(new URL(place, requireSetting("BETTER_AUTH_URL")), { redirect: "manual", ...options });
  if (response.status >= 400) {
    throw new Error(`${options.method ?? "GET"} ${place} answered ${response.status}: ${await response.text()}`);
  }
  return response;
}

export async function becomeFirstAdmin(): Promise<Record<string, string>> {
  const { origin } = new URL(requireSetting("BETTER_AUTH_URL"));
  const started = await ask("/api/auth/sign-in/social", {
    method: "POST",
    headers: { "content-type": "application/json", origin },
    body: JSON.stringify({ provider: "pocket-id", callbackURL: "/" }),
  });
  const { searchParams: asked } = new URL(redirectSchema.parse(await started.json()).url);
  const back = new URLSearchParams({ code: asked.get("nonce") ?? "", state: asked.get("state") ?? "" });
  const signedIn = await ask(`/api/auth/callback/pocket-id?${back}`, { headers: { cookie: cookiesOf(started) } });
  const visitor = { cookie: cookiesOf(signedIn), origin };
  await ask("/api/admin/settings", { headers: visitor });
  return visitor;
}

function cookiesOf({ headers }: Response): string {
  return headers
    .getSetCookie()
    .map((cookie) => cookie.replace(/;.*$/u, ""))
    .join("; ");
}
