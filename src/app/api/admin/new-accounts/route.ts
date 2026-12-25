import { z } from "zod";

import { mayChangeSettings, newAccountsSchema } from "../../../../lib/access-rules.ts";
import type { NewAccounts } from "../../../../lib/access-rules.ts";
import type { User } from "../../../../lib/user.ts";
import { changeAsAdmin } from "../../../../server/admin-change.ts";
import type { AdminChange } from "../../../../server/admin-change.ts";
import { adminRoute } from "../../../../server/admin.ts";
import { fail, readJson } from "../../../../server/requests.ts";
import { readSettings, saveNewAccounts } from "../../../../server/settings.ts";

export const runtime = "nodejs";

const MAX_LENGTH = 100;
const wantedSchema = z.object({ newAccounts: newAccountsSchema });

async function change(request: Request, admin: User): Promise<Response> {
  const wanted = await readJson(request, wantedSchema, MAX_LENGTH);
  if (wanted instanceof Response) {
    return wanted;
  }
  const isSaved = await changeAsAdmin(admin.id, setNewAccounts(wanted.newAccounts));
  return isSaved ? Response.json(wanted) : fail(403, "Only a super admin can change who can create an account.");
}

function setNewAccounts(after: NewAccounts): AdminChange {
  return {
    isAllowed: ({ role }) => mayChangeSettings(role),
    apply: (database) => {
      const { newAccounts: before } = readSettings(database);
      if (before === after) {
        return null;
      }
      saveNewAccounts(database, after);
      return { action: "changed-new-accounts", about: null, before, after };
    },
  };
}

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ PUT: change });
