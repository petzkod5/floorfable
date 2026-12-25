import { beforeAll, vi } from "vitest";
import { z } from "zod";

import type { User } from "../lib/user.ts";
import { currentUser } from "../server/auth.ts";
import { callAuth, cookieFrom } from "./accounts.ts";
import { follow } from "./mailbox.ts";

export type Arrival = { place: string | null; user: User | null };

const redirectSchema = z.object({ url: z.string() });

export function offerGitHub(): void {
  beforeAll(() => {
    vi.stubEnv("GITHUB_CLIENT_ID", "floorfable");
    vi.stubEnv("GITHUB_CLIENT_SECRET", "secret");
  });
}

export async function signInWithGitHub(email: string, isConfirmedThere = true): Promise<Arrival> {
  return arriveFrom("github", [
    { access_token: "token", token_type: "bearer" },
    { id: email, login: "tester", name: "Tester", email: null },
    [{ email, primary: true, verified: isConfirmedThere }],
  ]);
}

export async function arriveFrom(provider: "github" | "apple", answers: object[]): Promise<Arrival> {
  const started = await callAuth("/sign-in/social", { provider, callbackURL: "/", errorCallbackURL: "/login" });
  const { url } = redirectSchema.parse(await started.json());
  const state = new URL(url).searchParams.get("state") ?? "";
  const service = vi.fn<typeof fetch>();
  for (const answer of answers) {
    service.mockResolvedValueOnce(Response.json(answer));
  }
  vi.stubGlobal("fetch", service);
  const back = await follow(
    `http://localhost/api/auth/callback/${provider}?code=code&state=${encodeURIComponent(state)}`,
    cookieFrom(started),
  );
  vi.unstubAllGlobals();
  const user = await currentUser(new Headers({ cookie: cookieFrom(back), host: "localhost" }));
  return { place: back.headers.get("location"), user };
}
