import { mayOpenPanel } from "../lib/access-rules.ts";
import type { User } from "../lib/user.ts";
import { saveEntry } from "./audit-entries.ts";
import type { AuditEntry } from "./audit-entries.ts";
import { transact } from "./current-database.ts";
import { holdAccessAlone } from "./locks.ts";
import { findStillSignedIn } from "./people.ts";
import type { SignedInUser } from "./people.ts";

export type Admin = SignedInUser;
export type AdminChange<Result> = {
  isAllowed: (admin: User) => boolean | Promise<boolean>;
  apply: (admin: User) => Promise<{ result: Result; entry: AuditEntry | null }>;
};

export class NoLongerAdminError extends Error {
  override name = "NoLongerAdminError";
}

export async function changeAsAdmin<Result>(
  asked: Admin,
  { isAllowed, apply }: AdminChange<Result>,
): Promise<Result | "not-allowed"> {
  return transact(async () => {
    await holdAccessAlone();
    const admin = await findStillAdmin(asked);
    if (!admin) {
      throw new NoLongerAdminError();
    }
    if (!(await isAllowed(admin))) {
      return "not-allowed";
    }
    const { result, entry } = await apply(admin);
    if (entry) {
      await saveEntry(admin.email, entry);
    }
    return result;
  });
}

async function findStillAdmin(asked: Admin): Promise<User | null> {
  const user = await findStillSignedIn(asked);
  return user && mayOpenPanel(user.role) ? user : null;
}
