import { headers } from "next/headers";
import { describe, expect, it, vi } from "vitest";

import { newUser, tempAccounts } from "../../test/accounts.ts";
import { boss, idOf, newAdmin, offerPeople, setBlocked } from "../../test/people.ts";
import elsewherePage, { generateMetadata } from "./page.tsx";

vi.mock(import("next/headers"), async (load) => ({ ...(await load()), headers: vi.fn<typeof headers>() }));

tempAccounts();
offerPeople();

async function answerTo(cookie: string, address: string) {
  vi.mocked(headers).mockResolvedValue(new Headers({ cookie, host: "localhost" }));
  const visit = { params: Promise.resolve({ elsewhere: address.split("/") }) };
  return { metadata: await generateMetadata(visit), page: await elsewherePage(visit).catch(String) };
}

describe("an address that doesn't exist", () => {
  it("gets the same answer as Admin, unless an admin asks for it", async () => {
    const resident = await newUser("resident@example.com");
    const blocked = await newAdmin("blocked@example.com");
    await setBlocked(await idOf("blocked@example.com"), true);
    const visits = [
      { cookie: "", address: "made-up" },
      { cookie: "", address: "admin" },
      { cookie: resident.cookie, address: "admin" },
      { cookie: blocked.cookie, address: "admin" },
    ];
    const answers = await Array.fromAsync(visits, async ({ cookie, address }) => answerTo(cookie, address));
    const missing = { metadata: {}, page: "Error: NEXT_HTTP_ERROR_FALLBACK;404" };

    expect(answers).toStrictEqual(visits.map(() => missing));
    await expect(answerTo(boss.cookie, "admin")).resolves.toHaveProperty("page.props.me.email", "boss@example.com");
  });
});
