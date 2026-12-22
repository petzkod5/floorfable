import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { auth, currentUser } from "../../../../server/auth.ts";
import { db } from "../../../../server/db.ts";
import { callAuth, cookieFrom, newUser, signIn, signUp, tempAccounts } from "../../../../test/accounts.ts";
import { fakePocketId } from "../../../../test/fake-pocket-id.ts";

const pocketId = fakePocketId();
tempAccounts();

const redirectSchema = z.object({ url: z.string() });
const resetSchema = z.object({ identifier: z.string() });

async function resetToken() {
  const database = await db();
  const row = database.prepare("SELECT identifier FROM verifications WHERE identifier LIKE 'reset-password:%'").get();
  return resetSchema.parse(row).identifier.replace("reset-password:", "");
}

async function signInWithPocketId({ nonce }: { nonce?: string } = {}) {
  const started = await callAuth("/sign-in/social", {
    provider: "pocket-id",
    callbackURL: "/?fable=1",
    errorCallbackURL: "/login?next=%2F%3Ffable%3D1",
  });
  const { url } = redirectSchema.parse(await started.json());
  const asked = new URL(url).searchParams;
  pocketId.nonce = nonce ?? asked.get("nonce") ?? "";
  const back = new URL(asked.get("redirect_uri") ?? "");
  back.searchParams.set("code", "code");
  back.searchParams.set("state", asked.get("state") ?? "");
  const { handler } = await auth();
  const response = await handler(new Request(back, { headers: { cookie: cookieFrom(started) } }));
  const user = await currentUser(new Headers({ cookie: cookieFrom(response), host: "localhost" }));
  return { place: response.headers.get("location"), user, callback: back.pathname };
}

describe("signing in with Pocket ID", () => {
  it("makes an account and goes back to where someone was", async () => {
    pocketId.profile = { sub: "1", email: "first@example.com", email_verified: true, name: "" };
    const { place, user, callback } = await signInWithPocketId();

    expect(callback).toBe("/api/auth/callback/pocket-id");
    expect(place).toBe("/?fable=1");
    expect(user?.email).toBe("first@example.com");
  });

  it("refuses an answer that was meant for another sign-in", async () => {
    pocketId.profile = { sub: "5", email: "replayed@example.com", email_verified: true, name: "Replayed" };
    const { place, user } = await signInWithPocketId({ nonce: "from another sign-in" });

    expect(place).toContain("/login?next=%2F%3Ffable%3D1&error=");
    expect(user).toBeNull();
  });

  it("refuses an answer without a signed ID token", async () => {
    pocketId.profile = { sub: "6", email: "unsigned@example.com", email_verified: true, name: "Unsigned" };
    pocketId.sendsIdToken = false;
    const { place, user } = await signInWithPocketId();
    pocketId.sendsIdToken = true;

    expect(place).toContain("/login?next=%2F%3Ffable%3D1&error=");
    expect(user).toBeNull();
  });

  it("joins an account whose email both sides have verified", async () => {
    const { cookie } = await newUser("both@example.com");
    pocketId.profile = { sub: "2", email: "both@example.com", email_verified: true, name: "Both" };
    const { user } = await signInWithPocketId();

    await expect(currentUser(new Headers({ cookie, host: "localhost" }))).resolves.toStrictEqual(user);
  });

  it("refuses to join when Pocket ID hasn't verified the email", async () => {
    await newUser("theirs@example.com");
    pocketId.profile = { sub: "3", email: "theirs@example.com", email_verified: false, name: "Theirs" };
    const { place, user } = await signInWithPocketId();

    expect(place).toBe("/login?next=%2F%3Ffable%3D1&error=account_not_linked");
    expect(user).toBeNull();
  });

  it("refuses to join when we haven't verified the email", async () => {
    await signUp({ email: "ours@example.com" });
    pocketId.profile = { sub: "4", email: "ours@example.com", email_verified: true, name: "Ours" };
    const { place, user } = await signInWithPocketId();

    expect(place).toContain("error=account_not_linked");
    expect(user).toBeNull();
  });

  it("leaves nothing of a stranger behind once the mailbox's owner sets a password", async () => {
    const email = "squatted@example.com";
    pocketId.profile = { sub: "7", email, email_verified: false, name: "Stranger" };
    await signInWithPocketId();
    await callAuth("/request-password-reset", { email, redirectTo: "/reset-password" });
    await callAuth("/reset-password", { token: await resetToken(), newPassword: "set from the mailbox" });
    const stranger = await signInWithPocketId();
    const owner = await signIn({ email, password: "set from the mailbox" });

    expect(stranger.user).toBeNull();
    expect(owner.status).toBe(200);
  });

  it("doesn't hold up everyone else when it stalls as sign-in is renewed", async () => {
    const { cookie } = await newUser("patient@example.com");
    const tomorrow = Date.now() + 25 * 60 * 60_000;
    vi.spyOn(Date, "now").mockReturnValue(tomorrow);
    pocketId.isStalled = true;
    const user = await currentUser(new Headers({ cookie, host: "localhost" }));
    pocketId.isStalled = false;
    vi.restoreAllMocks();

    expect(user?.email).toBe("patient@example.com");
  });
});
