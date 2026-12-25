import { beforeEach, describe, expect, it, vi } from "vitest";

import { db } from "../../../../server/db.ts";
import { sendEmail } from "../../../../server/email.ts";
import { callAuth, cookieFrom, newUser, signIn, tempAccounts } from "../../../../test/accounts.ts";
import { post, save, titles } from "../../../../test/fables.ts";
import { offerApple, signInWithApple } from "../../../../test/fake-apple.ts";
import { fakeClaude } from "../../../../test/fake-claude.ts";
import { offerGitHub, signInWithGitHub } from "../../../../test/fake-github.ts";
import { holdReading, holdSave } from "../../../../test/held-requests.ts";
import { lastEmail, resetToken } from "../../../../test/mailbox.ts";
import {
  actionsAbout,
  blockSlowly,
  BOSS,
  idOf,
  isSignedIn,
  newAdmin,
  offerPeople,
  OTHER_BOSS,
  remove,
  roleNow,
  setAdmin,
  setBlocked,
  tracesOf,
  tryEverything,
} from "../../../../test/people.ts";

vi.mock(import("../../../../server/email.ts"), () => ({
  canSendEmail: () => true,
  sendEmail: vi.fn<typeof sendEmail>(),
}));

const SESSION_COLUMNS = "id, expiresAt, token, createdAt, updatedAt, ipAddress, userAgent, userId";

const claude = fakeClaude();
tempAccounts();
offerGitHub();
offerApple();
offerPeople();

async function answerTo(email: string, password: string) {
  const response = await callAuth("/sign-in/email", { email, password });
  return { status: response.status, headers: [...response.headers], body: await response.text() };
}

describe("managing people", () => {
  beforeEach(() => {
    vi.mocked(sendEmail).mockClear();
  });

  it("signs a blocked person out everywhere at once, until they're unblocked, and keeps their Fables", async () => {
    const email = "blocked@example.com";
    const here = await newUser(email);
    const elsewhere = { cookie: cookieFrom(await signIn({ email })) };
    await save(here, { title: "Kept" });
    const id = await idOf(email);
    const database = await db();
    database.exec(`CREATE TEMP TABLE under_way AS SELECT ${SESSION_COLUMNS} FROM sessions WHERE userId = '${id}'`);
    const reading = await holdReading(here);
    const blocked = await setBlocked(id, true);
    const sessions = database.prepare("SELECT 1 FROM sessions WHERE userId = ?").all(id);
    database.exec(`INSERT INTO sessions (${SESSION_COLUMNS}) SELECT * FROM under_way`);
    const read = await reading.finish();

    expect([blocked.status, sessions, read, claude.requests]).toStrictEqual([204, [], 401, []]);
    await expect(isSignedIn(here)).resolves.toStrictEqual([false, false]);
    await expect(isSignedIn(elsewhere)).resolves.toStrictEqual([false, false]);
    await expect(post(here)).resolves.toMatchObject({ status: 401 });

    const byPassword = await signIn({ email });

    await expect(byPassword.json()).resolves.toMatchObject({ code: "BLOCKED" });
    expect(byPassword.headers.getSetCookie()).toStrictEqual([]);
    expect([await signInWithGitHub(email), await signInWithApple(email)]).toMatchObject([
      { user: null },
      { user: null },
    ]);

    await setBlocked(id, false);

    await expect(isSignedIn(here)).resolves.toStrictEqual([false, false]);
    await expect(titles({ cookie: cookieFrom(await signIn({ email })) })).resolves.toStrictEqual(["Kept"]);
    await expect(actionsAbout(email)).resolves.toStrictEqual(["blocked", "unblocked"]);
  });

  it("tells only someone with the right password that they're blocked", async () => {
    const email = "quiet@example.com";
    await newUser(email);
    await newUser("ordinary@example.com");
    await setBlocked(await idOf(email), true);
    const [blocked, ordinary, right] = [
      await answerTo(email, "a wrong password"),
      await answerTo("ordinary@example.com", "a wrong password"),
      await signInWithGitHub(email),
    ];

    expect(blocked).toStrictEqual(ordinary);
    expect(right.place).toContain("/login?error=BLOCKED");
  });

  it("leaves nothing of a deleted person, not even through a save or a link from before", async () => {
    const email = "deleted@example.com";
    const person = await newUser(email);
    const id = await idOf(email);
    const fable = await save(person);
    const database = await db();
    database
      .prepare("INSERT INTO fable_floor_pictures (fable_id, floor, picture, picture_type) VALUES (?, 1, '', '')")
      .run(fable);
    await callAuth("/request-password-reset", { email, redirectTo: "/reset-password" });
    await vi.waitFor(() => expect(lastEmail()?.text).toContain("/reset-password/"));
    const token = await resetToken();
    await answerTo(email, "a wrong password");
    const saving = await holdSave(person, fable);
    const mistyped = await remove(id, "delete@example.com");
    const wasKept = await isSignedIn(person);
    const deleted = await remove(id, " Deleted@example.com ");
    const saved = await saving.finish();
    const traces = await tracesOf(id, email);
    const again = await newUser(email);
    const reset = await callAuth("/reset-password", { token, newPassword: "chosen from an old link" });

    expect([mistyped.status, wasKept, deleted.status, saved]).toStrictEqual([400, [true, true], 204, 401]);
    expect(traces).toStrictEqual({ traces: 0, pictures: 0 });
    await expect(isSignedIn(person)).resolves.toStrictEqual([false, false]);
    expect(reset.status).toBe(400);
    await expect(titles(again)).resolves.toStrictEqual([]);
    await expect(actionsAbout(email)).resolves.toStrictEqual(["deleted"]);
  });

  it("lets super admins act on admins and users, admins only on users, and nobody on themselves", async () => {
    const [admin, user] = [await newAdmin("admin@example.com"), await newUser("user@example.com")];
    await newAdmin("other-admin@example.com");
    await Promise.all(
      [OTHER_BOSS, "unconfirmed@example.com", "victim@example.com", "last@example.com"].map(async (email) =>
        newUser(email),
      ),
    );
    const database = await db();
    database.exec("UPDATE users SET emailVerified = 0 WHERE email = 'unconfirmed@example.com'");
    const everyone = database.prepare("SELECT email, is_admin, is_blocked, is_exception FROM users");
    const before = everyone.all();
    const refused = {
      superOnSuper: await tryEverything(OTHER_BOSS),
      superOnSelf: await tryEverything(BOSS),
      superOnUnconfirmed: await tryEverything("unconfirmed@example.com"),
      adminOnSuper: await tryEverything(BOSS, admin),
      adminOnAdmin: await tryEverything("other-admin@example.com", admin),
      adminOnSelf: await tryEverything("admin@example.com", admin),
      userOnUser: await tryEverything("victim@example.com", user),
    };
    const after = everyone.all();
    const allowed = {
      adminOnUser: await tryEverything("victim@example.com", admin),
      superOnAdmin: await tryEverything("other-admin@example.com"),
      superOnUser: await tryEverything("last@example.com"),
    };

    expect(refused).toStrictEqual({
      superOnSuper: [200, 403, 403, 403, 403],
      superOnSelf: [200, 403, 403, 403, 403],
      superOnUnconfirmed: [410, 410, 410, 410, 410],
      adminOnSuper: [200, 403, 403, 403, 403],
      adminOnAdmin: [200, 403, 403, 403, 403],
      adminOnSelf: [200, 403, 403, 403, 403],
      userOnUser: [404, 404, 404, 404, 404],
    });
    expect(after).toStrictEqual(before);
    expect(allowed).toStrictEqual({
      adminOnUser: [200, 403, 403, 204, 204],
      superOnAdmin: [200, 204, 204, 204, 204],
      superOnUser: [200, 204, 204, 204, 204],
    });
    await expect(actionsAbout("last@example.com")).resolves.toStrictEqual([
      "made-admin",
      "made-exception",
      "blocked",
      "deleted",
    ]);
  });

  it("refuses what an admin asked for when they're removed as admin before it's done", async () => {
    const email = "former@example.com";
    const former = await newAdmin(email);
    await newUser("spared@example.com");
    const { blocking, reading, arrive } = blockSlowly(await idOf("spared@example.com"), former);
    await reading;
    await setAdmin(await idOf(email), false);
    arrive();
    const { status } = await blocking;

    expect(status).toBe(404);
    await expect(actionsAbout("spared@example.com")).resolves.toStrictEqual([]);
    await expect(actionsAbout(email)).resolves.toStrictEqual(["made-admin", "removed-admin"]);
    await expect(isSignedIn(former)).resolves.toStrictEqual([true, true]);
  });

  it("lets in a blocked admin whose address is in ADMIN_EMAILS, and gives back what was saved after that", async () => {
    const email = "promoted@example.com";
    await newAdmin(email);
    await setBlocked(await idOf(email), true);
    vi.stubEnv("ADMIN_EMAILS", `${BOSS}, ${email}`);
    const cookie = cookieFrom(await signIn({ email }));
    const listed = await roleNow({ cookie });
    vi.stubEnv("ADMIN_EMAILS", BOSS);
    const taken = await roleNow({ cookie });
    await setBlocked(await idOf(email), false);
    const unblocked = await roleNow({ cookie: cookieFrom(await signIn({ email })) });

    expect([listed, taken, unblocked]).toStrictEqual(["super", null, "admin"]);
  });
});
