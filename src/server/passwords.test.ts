import { describe, expect, it } from "vitest";

import { checkPassword, hashPassword } from "./passwords.ts";

describe("passwords", () => {
  it("salts each hash, so two people with the same password look different", async () => {
    const first = await hashPassword("same");

    await expect(hashPassword("same")).resolves.not.toBe(first);
  });

  it("treats differently composed letters as the same password", async () => {
    const stored = await hashPassword("caf\u00E9 au lait");

    await expect(checkPassword("cafe\u0301 au lait", stored)).resolves.toBe(true);
  });

  it.each(["scrypt$99999999$8$1$c2FsdA==$AA==", "scrypt$16384$8$1$c2FsdA==$AAAA"])(
    "refuses the damaged record %o instead of trying it",
    async (stored) => {
      await expect(checkPassword("x", stored)).resolves.toBe(false);
    },
  );
});
