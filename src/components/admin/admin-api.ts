import type { NewAccounts } from "../../lib/access-rules.ts";
import { RefusedError } from "../refused-error.ts";
import { request } from "../request.ts";
import { SignedOutError } from "../signed-out-error.ts";

const NOT_FOUND = 404;

export async function saveNewAccounts(newAccounts: NewAccounts): Promise<void> {
  await change("/api/admin/new-accounts", { newAccounts });
}

async function change(url: string, wanted: object): Promise<void> {
  try {
    await request(url, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(wanted),
    });
  } catch (error) {
    if (error instanceof RefusedError && error.status === NOT_FOUND) {
      throw new SignedOutError("You're not signed in as an admin any more. Sign in again.", { cause: error });
    }
    throw error;
  }
}
