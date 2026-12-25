import { z } from "zod";

import { mayChangeSettings, newAccountsSchema } from "../../../../lib/access-rules.ts";
import type { AccessSettings, NewAccounts } from "../../../../lib/access-rules.ts";
import { changeAsAdmin } from "../../../../server/admin-change.ts";
import type { Admin, AdminChange } from "../../../../server/admin-change.ts";
import { adminRoute } from "../../../../server/admin.ts";
import { fail, readJson } from "../../../../server/requests.ts";
import { readSettings, saveNewAccounts } from "../../../../server/settings.ts";

export const runtime = "nodejs";

const MAX_LENGTH = 100;
const wantedSchema = z.object({ newAccounts: newAccountsSchema });

async function change(request: Request, admin: Admin): Promise<Response> {
  const wanted = await readJson(request, wantedSchema, MAX_LENGTH);
  if (wanted instanceof Response) {
    return wanted;
  }
  const saved = await changeAsAdmin(admin, setNewAccounts(wanted.newAccounts));
  return saved === "not-allowed"
    ? fail(403, "Only a super admin can change who can create an account.")
    : Response.json(saved);
}

function setNewAccounts(after: NewAccounts): AdminChange<AccessSettings> {
  return {
    isAllowed: ({ role }) => mayChangeSettings(role),
    apply: (database) => {
      const settings = readSettings(database);
      const { newAccounts: before } = settings;
      const result = { ...settings, newAccounts: after };
      if (before === after) {
        return { result, entry: null };
      }
      saveNewAccounts(database, after);
      return { result, entry: { action: "changed-new-accounts", about: null, before, after } };
    },
  };
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ PUT: change });
