import { describe, expect, it } from "vitest";

import { finishBackground, runInBackground } from "../server/background.ts";
import { transact } from "../server/current-database.ts";
import { startEmail } from "../server/lockout.ts";
import { countJoining, tempAccounts } from "./accounts.ts";

tempAccounts();

describe("work in the background", () => {
  it("is no part of the transaction it was started in, and goes on when that is undone", async () => {
    const { promise: isUndone, resolve: goOn } = Promise.withResolvers<null>();
    const undone = transact(async () => {
      runInBackground(async () => {
        await startEmail("early@example.com", 1);
        await isUndone;
        await startEmail("late@example.com", 1);
      });
      await countJoining();
      throw new Error("This can't be saved.");
    });

    await expect(undone).rejects.toThrow("can't be saved");

    goOn(null);
    await finishBackground();

    await expect(startEmail("early@example.com", 1)).resolves.toBe(false);
    await expect(startEmail("late@example.com", 1)).resolves.toBe(false);
  });
});
