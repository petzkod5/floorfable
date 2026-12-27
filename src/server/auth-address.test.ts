import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { findAuthAddress } from "./auth-address.ts";

const SECRET = "a".repeat(32);

function setAddress(address: string, secret: string) {
  vi.stubEnv("BETTER_AUTH_URL", address);
  vi.stubEnv("BETTER_AUTH_SECRET", secret);
}

describe("the address and secret in production", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "production");
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it.each(["https://floorfable.example.com", "http://localhost:3000"])("can be %s", async (address) => {
    setAddress(address, SECRET);

    await expect(findAuthAddress()).resolves.toStrictEqual({ baseURL: address, secret: SECRET });
  });

  it("can't be an address that isn't private on the way", async () => {
    setAddress("http://localhost.evil.example", SECRET);

    await expect(findAuthAddress()).rejects.toThrow("https://");
  });

  it("can't have a secret that's easy to guess", async () => {
    setAddress("https://floorfable.example.com", "short");

    await expect(findAuthAddress()).rejects.toThrow("at least 32 characters");
  });
});
