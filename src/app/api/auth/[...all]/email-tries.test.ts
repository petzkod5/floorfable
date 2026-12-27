import { setTimeout as pause } from "node:timers/promises";

import { beforeEach, describe, expect, it, vi } from "vitest";

import { explainWithoutSecrets } from "../../../../server/email-error.ts";
import { sendEmail } from "../../../../server/email.ts";
import { sendLimited } from "../../../../server/limited-email.ts";
import { startEmail } from "../../../../server/lockout.ts";
import { tempAccounts } from "../../../../test/accounts.ts";
import { eventually } from "../../../../test/eventually.ts";

vi.mock(import("../../../../server/email.ts"), () => ({ sendEmail: vi.fn<typeof sendEmail>() }));
vi.mock(import("node:timers/promises"), { spy: true });

const failure = (details: object) =>
  explainWithoutSecrets(Object.assign(new Error("The email service failed."), details), {
    subject: "Reset your password",
    longestSeconds: 15,
  });
const REFUSED_FOR_NOW = failure({ code: "EENVELOPE", response: "451 later", responseCode: 451 });
const NOT_REACHED = failure({ code: "ESOCKET", errors: [{ syscall: "connect" }, { syscall: "connect" }] });
const REFUSED = failure({ code: "EENVELOPE", response: "550 no", responseCode: 550 });
const NO_ANSWER = failure({ code: "ETIMEDOUT", timeoutType: "SOCKET_TIMEOUT" });

tempAccounts();

async function send(to: string) {
  return sendLimited("password link", { to, subject: "Reset your password", text: "A link" });
}

describe("an email that the service didn't take", () => {
  beforeEach(() => {
    vi.mocked(sendEmail).mockReset();
    vi.mocked(pause).mockReset().mockResolvedValue(null);
  });

  it("is tried again after a short failure, and counts once", async () => {
    const to = "patient@example.com";
    vi.mocked(sendEmail).mockRejectedValueOnce(REFUSED_FOR_NOW).mockRejectedValueOnce(NOT_REACHED);
    await send(to);

    expect(sendEmail).toHaveBeenCalledTimes(3);
    await expect(startEmail(to, 1)).resolves.toBe(false);
    await expect(startEmail(to, 2)).resolves.toBe(true);
  });

  it("isn't tried again if it was refused for good or may have been taken", async () => {
    const to = "once@example.com";
    vi.mocked(sendEmail).mockRejectedValueOnce(REFUSED).mockRejectedValueOnce(NO_ANSWER);

    await expect(send(to)).rejects.toThrow("answered 550");
    await expect(send(to)).rejects.toThrow("ETIMEDOUT");
    expect(sendEmail).toHaveBeenCalledTimes(2);
    await expect(startEmail(to, 1)).resolves.toBe(true);
  });

  it("only waits with 50 others for its next try", async () => {
    const { promise: isLater, resolve: goOn } = Promise.withResolvers<null>();
    vi.mocked(pause).mockReturnValue(isLater);
    vi.mocked(sendEmail).mockRejectedValue(REFUSED_FOR_NOW);
    const sent = Array.from({ length: 60 }, async (_, index) => send(`crowd-${index}@example.com`));
    const allSent = Promise.allSettled(sent);
    await eventually(() => expect(sendEmail).toHaveBeenCalledTimes(60));
    vi.mocked(sendEmail).mockReset();
    goOn(null);
    const results = await allSent;

    expect(results.filter(({ status }) => status === "fulfilled")).toHaveLength(50);
  });
});
