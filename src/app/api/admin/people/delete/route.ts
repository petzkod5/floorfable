import { z } from "zod";

import type { Admin } from "../../../../../server/admin-change.ts";
import { adminRoute } from "../../../../../server/admin.ts";
import { changePerson, deleteAccount } from "../../../../../server/managed-people.ts";
import { readJson } from "../../../../../server/requests.ts";

export const runtime = "nodejs";

const MAX_LENGTH = 20_000;
const wantedSchema = z.object({ id: z.string(), typedEmail: z.string().trim().toLowerCase() });

async function remove(request: Request, admin: Admin): Promise<Response> {
  const wanted = await readJson(request, wantedSchema, MAX_LENGTH);
  return wanted instanceof Response ? wanted : changePerson(admin, wanted.id, deleteAccount(wanted.typedEmail));
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ POST: remove });
