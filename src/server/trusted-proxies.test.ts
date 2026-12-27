import { afterEach, describe, expect, it, vi } from "vitest";

import { findTrustedProxies } from "./trusted-proxies.ts";

describe("the trusted proxies", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("can be addresses and ranges", () => {
    vi.stubEnv("TRUSTED_PROXIES", "10.0.0.1, 192.168.0.0/16,::1, fd00::/8");

    expect(findTrustedProxies()).toStrictEqual(["10.0.0.1", "192.168.0.0/16", "::1", "fd00::/8"]);
  });

  it("can't be names", () => {
    vi.stubEnv("TRUSTED_PROXIES", "10.0.0.1,proxy.example.com");

    expect(() => findTrustedProxies()).toThrow("proxy.example.com");
  });
});
