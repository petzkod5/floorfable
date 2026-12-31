import { afterEach, describe, expect, it, vi } from "vitest";

import { itemAt } from "../../../../lib/item-at.ts";
import { newUser, tempAccounts } from "../../../../test/accounts.ts";
import { boss, BOSS, idOf, offerPeople } from "../../../../test/people.ts";
import type { Visitor } from "../../../../test/people.ts";
import { POST as choose } from "./choice/route.ts";
import { GET as readFile } from "./file/route.ts";
import { GET as list } from "./route.ts";

tempAccounts();
offerPeople();

const ADDRESS = "http://localhost/api/admin/models";
const PICK = { choice: "picked", job: "1", draft: "2", quarterTurns: 3 };

function answerWith(response: Response) {
  const fetch = vi.fn<(url: URL, init: RequestInit) => Promise<Response>>().mockResolvedValue(response);
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

async function send(visitor: Partial<Visitor>, body: object): Promise<Response> {
  return choose(new Request(`${ADDRESS}/choice`, { method: "POST", headers: visitor, body: JSON.stringify(body) }));
}

describe("choosing between 3D models", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("is only there for admins, and asks the catalog nothing for anyone else", async () => {
    const fetch = answerWith(Response.json({ ok: true }));
    const visitors = [{}, await newUser("curious@example.com")];
    const answers = await Promise.all(
      visitors.flatMap((headers) => [
        list(new Request(ADDRESS, { headers })),
        readFile(new Request(`${ADDRESS}/file?draft=2&file=shape`, { headers })),
        send(headers, PICK),
      ]),
    );

    expect(new Set(answers.map(({ status }) => status))).toStrictEqual(new Set([404]));
    expect(fetch).not.toHaveBeenCalled();
  });

  it("saves a choice with the id of the admin's own account, and says when someone else was faster", async () => {
    const fetch = answerWith(Response.json({ ok: true }));
    const saved = await send(boss, { ...PICK, reviewer: "somebody else" });
    const asked = new Request(...itemAt(fetch.mock.calls, 0));

    expect(saved.status).toBe(204);
    expect(new URL(asked.url).pathname).toBe("/v1/models/reviews/1");
    await expect(asked.json()).resolves.toStrictEqual({
      choice: "picked",
      draft: "2",
      quarterTurns: 3,
      reviewer: await idOf(BOSS),
    });

    answerWith(Response.json({ error: "Someone has already chosen." }, { status: 409 }));
    const late = await send(boss, PICK);

    expect(late.status).toBe(409);
    await expect(late.json()).resolves.toStrictEqual({ error: "Someone has already chosen." });
  });
});
