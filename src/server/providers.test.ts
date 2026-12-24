import { afterEach, describe, expect, it, vi } from "vitest";

import { findProviders, signInButtons, trustedOrigins } from "./providers.ts";

function setKeys(...names: string[]) {
  for (const name of names) {
    vi.stubEnv(name, `test-${name}`);
  }
}

describe("sign-in providers", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("have no button until all their keys are set", () => {
    setKeys("GOOGLE_CLIENT_ID", "POCKET_ID_CLIENT_ID", "POCKET_ID_CLIENT_SECRET", "APPLE_CLIENT_ID");

    expect(signInButtons()).toStrictEqual([]);
  });

  it("trust Apple's site only when Apple is on", () => {
    expect(trustedOrigins(findProviders())).toStrictEqual([]);

    setKeys("APPLE_CLIENT_ID", "APPLE_TEAM_ID", "APPLE_KEY_ID", "APPLE_PRIVATE_KEY");

    expect(trustedOrigins(findProviders())).toStrictEqual(["https://appleid.apple.com"]);
  });
});
