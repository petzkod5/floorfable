import { describe, expect, it } from "vitest";

import { safeNext } from "./redirect.ts";

describe("safeNext", () => {
  it("keeps places on this site", () => {
    expect(safeNext("/")).toBe("/");
    expect(safeNext("/?fable=1#fables")).toBe("/?fable=1#fables");
    expect(safeNext(["/a", "/b"])).toBe("/a");
  });

  it.each([
    ["nothing", undefined],
    ["another site", "https://evil.example"],
    ["a protocol-relative address", "//evil.example"],
    ["a backslash trick", `/${String.fromCodePoint(92)}evil.example`],
    ["a control character", "/ok\r\nSet-Cookie: x=y"],
    ["the login page", "/login?next=/"],
    ["an address that's too long to sign in with", `/${"x".repeat(1000)}`],
  ])("sends %s to the studio", (_, value) => {
    expect(safeNext(value)).toBe("/");
  });
});
