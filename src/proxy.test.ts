import { unstable_doesMiddlewareMatch as runsFor } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { config, proxy } from "./proxy.ts";

const NONCE = /'nonce-[\w+/]{22}=='/u;

describe("what a page may load", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("is only our own files, inline scripts with this answer's nonce, and pictures of store products", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("CATALOG_PICTURES_URL", "https://pictures.test/catalog");
    const policies = [askForPolicy(), askForPolicy()];

    expect(policies[0]?.replace(NONCE, "NONCE").split("; ")).toStrictEqual([
      "default-src 'none'",
      "script-src 'self' NONCE",
      "style-src 'self'",
      "style-src-attr 'unsafe-inline'",
      "img-src 'self' blob: data: https://pictures.test",
      "font-src 'self'",
      "media-src 'self'",
      "connect-src 'self' data:",
      "worker-src 'self'",
      "manifest-src 'self'",
      "form-action 'self'",
      "base-uri 'none'",
      "frame-ancestors 'none'",
    ]);
    expect(policies[0]).not.toBe(policies[1]);
  });

  it("is set without Next.js keeping an upload in memory and cutting it off", () => {
    const paths = ["/", "/admin", "/nowhere/at/all", "/api/read-plan", "/api/fables/1"];
    const plainForm = { "content-length": "60" };
    const flood = { "content-length": "10000000" };

    expect(paths.filter((url) => runsFor({ config, url }))).toStrictEqual(["/", "/admin", "/nowhere/at/all"]);
    expect(runsFor({ config, url: "/login", headers: plainForm })).toBe(true);
    expect(runsFor({ config, url: "/login", headers: flood })).toBe(false);
    expect(runsFor({ config, url: "/login", headers: { "transfer-encoding": "chunked" } })).toBe(false);
  });
});

function askForPolicy(): string {
  return proxy(new NextRequest("http://localhost/login")).headers.get("content-security-policy") ?? "";
}
