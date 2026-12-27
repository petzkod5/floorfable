import { vi } from "vitest";

const QUICK_COST = 2;

vi.mock(import("node:crypto"), async (load) => {
  const crypto = await load();
  const scrypt = new Proxy(crypto.scrypt, {
    apply: (target, self, given: unknown[]) => {
      Reflect.apply(
        target,
        self,
        given.map((part) => makeQuick(part)),
      );
    },
  });
  return { ...crypto, scrypt };
});

function makeQuick(given: unknown): unknown {
  return typeof given === "object" && given !== null && "cost" in given ? { ...given, cost: QUICK_COST } : given;
}
