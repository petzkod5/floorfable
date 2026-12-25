import { z } from "zod";

import type { EmergencyReply } from "../../../../lib/emergency.ts";
import { changeAsAdmin } from "../../../../server/admin-change.ts";
import type { Admin } from "../../../../server/admin-change.ts";
import { adminRoute } from "../../../../server/admin.ts";
import { db } from "../../../../server/db.ts";
import { foreseeEmergency, setSignIn } from "../../../../server/emergency.ts";
import { fail, readJson } from "../../../../server/requests.ts";

export const runtime = "nodejs";

const MAX_LENGTH = 100;
const wantedSchema = z.object({ isSignInOn: z.boolean() });

async function foresee(): Promise<Response> {
  const foreseen = foreseeEmergency(await db());
  return Response.json(foreseen satisfies EmergencyReply, { headers: { "cache-control": "private, no-store" } });
}

async function change(request: Request, admin: Admin): Promise<Response> {
  const wanted = await readJson(request, wantedSchema, MAX_LENGTH);
  if (wanted instanceof Response) {
    return wanted;
  }
  const saved = await changeAsAdmin(admin, setSignIn(wanted.isSignInOn));
  return saved === "not-allowed" ? fail(403, "Only a super admin can turn sign-in on or off.") : Response.json(saved);
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ GET: foresee, PUT: change });
