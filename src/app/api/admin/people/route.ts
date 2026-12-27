import type { PeopleReply } from "../../../../lib/people.ts";
import { adminRoute } from "../../../../server/admin.ts";
import { listPeople } from "../../../../server/managed-people.ts";
import { sumCosts } from "../../../../server/reading-costs.ts";

export const runtime = "nodejs";

async function list(): Promise<Response> {
  const [accounts, { month, everyone, deleted, of }] = await Promise.all([listPeople(), sumCosts()]);
  const reply: PeopleReply = {
    people: accounts.map((account) => ({ ...account, costs: of(account.id) })),
    month: month.getTime(),
    costs: { everyone, deleted },
  };
  return Response.json(reply, { headers: { "cache-control": "private, no-store" } });
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ GET: list });
