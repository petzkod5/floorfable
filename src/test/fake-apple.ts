import { exportPKCS8, generateKeyPair, UnsecuredJWT } from "jose";
import { beforeAll, vi } from "vitest";

import { arriveFrom } from "./fake-github.ts";
import type { Arrival, Visitor } from "./fake-github.ts";

export function offerApple(): void {
  beforeAll(async () => {
    const { privateKey } = await generateKeyPair("ES256", { extractable: true });
    vi.stubEnv("APPLE_CLIENT_ID", "com.example.floorfable");
    vi.stubEnv("APPLE_TEAM_ID", "TEAM");
    vi.stubEnv("APPLE_KEY_ID", "KEY");
    vi.stubEnv("APPLE_PRIVATE_KEY", await exportPKCS8(privateKey));
  });
}

export async function signInWithApple(email: string, visitor: Visitor = {}): Promise<Arrival> {
  const { isConfirmedThere = true, cookie = "" } = visitor;
  const profile = new UnsecuredJWT({ email, email_verified: String(isConfirmedThere) }).setSubject(email);
  return arriveFrom("apple", [{ access_token: "token", token_type: "bearer", id_token: profile.encode() }], cookie);
}
