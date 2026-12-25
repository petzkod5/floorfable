import { beforeAll, vi } from "vitest";
import { z } from "zod";

import type { User } from "../lib/user.ts";
import { currentUser } from "../server/auth.ts";
import { callAuth, cookieFrom } from "./accounts.ts";
import { follow } from "./mailbox.ts";

type Arrival = { place: string | null; user: User | null };

const redirectSchema = z.object({ url: z.string() });

export function offerGitHub(): void {
  beforeAll(() => {
    vi.stubEnv("GITHUB_CLIENT_ID", "floorfable");
    vi.stubEnv("GITHUB_CLIENT_SECRET", "secret");
  });
}

export async function signInWithGitHub(email: string, isConfirmedThere = true): Promise<Arrival> {
  const started = await callAuth("/sign-in/social", {
    provider: "github",
    callbackURL: "/",
    errorCallbackURL: "/login",
  });
  const { url } = redirectSchema.parse(await started.json());
  const state = new URL(url).searchParams.get("state") ?? "";
  vi.stubGlobal("fetch", answerAsGitHub(email, isConfirmedThere));
  const back = await follow(
    `http://localhost/api/auth/callback/github?code=code&state=${encodeURIComponent(state)}`,
    cookieFrom(started),
  );
  vi.unstubAllGlobals();
  const user = await currentUser(new Headers({ cookie: cookieFrom(back), host: "localhost" }));
  return { place: back.headers.get("location"), user };
}

function answerAsGitHub(email: string, verified: boolean): typeof fetch {
  return vi
    .fn<typeof fetch>()
    .mockResolvedValueOnce(Response.json({ access_token: "token", token_type: "bearer" }))
    .mockResolvedValueOnce(Response.json({ id: email, login: "tester", name: "Tester", email: null }))
    .mockResolvedValueOnce(Response.json([{ email, primary: true, verified }]));
}
