import { z } from "zod";

import { requireSetting } from "../../src/server/env.ts";
import { ask } from "./ask.ts";
import type { Visitor } from "./ask.ts";

const redirectSchema = z.object({ url: z.string() });

export async function signIn(email: string, address: string): Promise<Visitor> {
  const { origin } = new URL(requireSetting("BETTER_AUTH_URL"));
  const from = { "x-visitor": address };
  const started = await ask("/api/auth/sign-in/social", {
    method: "POST",
    headers: { "content-type": "application/json", origin, ...from },
    body: JSON.stringify({ provider: "pocket-id", callbackURL: "/" }),
  });
  const { searchParams: asked } = new URL(redirectSchema.parse(await started.json()).url);
  const back = new URLSearchParams({ code: `${asked.get("nonce")} ${email}`, state: asked.get("state") ?? "" });
  const signedIn = await ask(`/api/auth/callback/pocket-id?${back}`, {
    headers: { cookie: cookiesOf(started), ...from },
  });
  return { cookie: cookiesOf(signedIn), origin, ...from };
}

function cookiesOf({ headers }: Response): string {
  return headers
    .getSetCookie()
    .map((cookie) => cookie.replace(/;.*$/u, ""))
    .join("; ");
}
