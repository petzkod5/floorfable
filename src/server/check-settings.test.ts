import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { checkSettings } from "./check-settings.ts";

const PASTED_SECRET = "pasted-secret";

describe("checking the settings before the app starts", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("BETTER_AUTH_URL", "https://floorfable.example.com");
    vi.stubEnv("BETTER_AUTH_SECRET", "a".repeat(32));
    vi.stubEnv("ADMIN_EMAILS", "owner@example.com");
    vi.stubEnv("S3_BUCKET", "floorfable");
    vi.stubEnv("S3_ACCESS_KEY_ID", "key");
    vi.stubEnv("S3_SECRET_ACCESS_KEY", "secret");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("lets the app start with only what it needs", () => {
    expect(checkSettings).not.toThrow();
  });

  it.each([
    [{ BETTER_AUTH_SECRET: "" }, "BETTER_AUTH_SECRET"],
    [{ GOOGLE_CLIENT_SECRET: PASTED_SECRET }, "GOOGLE_CLIENT_ID"],
    [{ CATALOG_API_URL: PASTED_SECRET }, "CATALOG_API_URL"],
    [{ S3_ENDPOINT: "rustfs:9000" }, "S3_ENDPOINT"],
    [
      { APPLE_CLIENT_ID: "app", APPLE_TEAM_ID: "team", APPLE_KEY_ID: "key", APPLE_PRIVATE_KEY: PASTED_SECRET },
      "APPLE_PRIVATE_KEY",
    ],
  ])("refuses %o and names the setting, but not its value", (settings, name) => {
    for (const [key, value] of Object.entries(settings)) {
      vi.stubEnv(key, value);
    }

    expect(checkSettings).toThrow(name);
    expect(checkSettings).not.toThrow(PASTED_SECRET);
  });
});
