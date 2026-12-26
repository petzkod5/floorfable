import { mayOpenPanel } from "../lib/access-rules.ts";
import type { AuditAction } from "../lib/audit.ts";
import type { User } from "../lib/user.ts";
import { currentDatabase, transact } from "./current-database.ts";
import { holdAccessAlone } from "./locks.ts";
import { findStillSignedIn } from "./people.ts";
import type { SignedInUser } from "./people.ts";
import { takeTurn } from "./turns.ts";

export type Admin = SignedInUser;
export type AuditEntry = {
  action: AuditAction;
  about: string | null;
  before: string | null;
  after: string | null;
  signedOut?: number;
};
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
  return transactAlone(async () => {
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

async function transactAlone<Result>(work: () => Promise<Result>): Promise<Result> {
  return takeTurn("every admin change", async () =>
    transact(async () => {
      await holdAccessAlone();
      return work();
    }),
  );
}

async function findStillAdmin(asked: Admin): Promise<User | null> {
  const user = await findStillSignedIn(asked);
  return user && mayOpenPanel(user.role) ? user : null;
}

async function saveEntry(admin: string, entry: AuditEntry): Promise<void> {
  const { action, about, before, after, signedOut } = entry;
  await currentDatabase()
    .insertInto("audit_log")
    .values({
      at: new Date(),
      admin,
      action,
      about,
      value_before: before,
      value_after: after,
      signed_out: signedOut ?? null,
    })
    .execute();
}
