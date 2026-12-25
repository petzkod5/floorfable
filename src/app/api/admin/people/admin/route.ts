import { z } from "zod";

import type { Admin } from "../../../../../server/admin-change.ts";
import { adminRoute } from "../../../../../server/admin.ts";
import { changePerson, setAdmin } from "../../../../../server/managed-people.ts";
import { readJson } from "../../../../../server/requests.ts";

export const runtime = "nodejs";

const MAX_LENGTH = 200;
const wantedSchema = z.object({ id: z.string(), isAdmin: z.boolean() });

async function change(request: Request, admin: Admin): Promise<Response> {
  const wanted = await readJson(request, wantedSchema, MAX_LENGTH);
  return wanted instanceof Response ? wanted : changePerson(admin, wanted.id, setAdmin(wanted.isAdmin));
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ PUT: change });
