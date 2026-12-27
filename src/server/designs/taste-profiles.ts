import { sql } from "kysely";

import type { BUSY } from "../../lib/auth-messages.ts";
import { NO_ANSWERS, tasteProfileSchema } from "../../lib/design/taste.ts";
import type { TasteProfile } from "../../lib/design/taste.ts";
import { currentDatabase } from "../current-database.ts";
import { isAt } from "../fables.ts";
import type { Address } from "../fables.ts";
import { writeWhileSignedIn } from "../people.ts";
import type { SignedInUser } from "../people.ts";

export async function readTaste(address: Address): Promise<TasteProfile | null> {
  const found = await currentDatabase()
    .selectFrom("fables")
    .leftJoin("taste_profiles", "fable_id", "id")
    .select(["answers", "designed_with"])
    .where(isAt(address))
    .executeTakeFirst();
  return found
    ? tasteProfileSchema.parse({ answers: found.answers ?? NO_ANSWERS, designedWith: found.designed_with })
    : null;
}

export async function saveTaste(
  user: SignedInUser,
  id: string,
  { answers, designedWith }: TasteProfile,
): Promise<"saved" | "gone" | "signed-out" | typeof BUSY> {
  return writeWhileSignedIn(user, async () => {
    const values = {
      answers: JSON.stringify(answers),
      designed_with: designedWith && JSON.stringify(designedWith),
      updated_at: sql<Date>`clock_timestamp()`,
    };
    const fable = await currentDatabase()
      .selectFrom("fables")
      .select("id")
      .where(isAt({ userId: user.id, id }))
      .forKeyShare()
      .executeTakeFirst();
    if (!fable) {
      return "gone";
    }
    await currentDatabase()
      .insertInto("taste_profiles")
      .values({ fable_id: fable.id, ...values })
      .onConflict((conflict) => conflict.column("fable_id").doUpdateSet(values))
      .execute();
    return "saved";
  });
}

export async function copyTaste(from: Address, to: string): Promise<void> {
  await currentDatabase()
    .insertInto("taste_profiles")
    .columns(["fable_id", "answers", "designed_with"])
    .expression((eb) =>
      eb
        .selectFrom("taste_profiles")
        .innerJoin("fables", "fables.id", "taste_profiles.fable_id")
        .select([sql<string>`${to}::uuid`.as("fable_id"), "answers", "designed_with"])
        .where(isAt(from)),
    )
    .execute();
}
