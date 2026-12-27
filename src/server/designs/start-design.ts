import { sql } from "kysely";

import type { BUSY } from "../../lib/auth-messages.ts";
import type { DesignOrder, NewDesign } from "../../lib/design/design.ts";
import { NO_ANSWERS } from "../../lib/design/taste.ts";
import type { Fable } from "../../lib/fable.ts";
import { currentDatabase } from "../current-database.ts";
import { getFable } from "../fables.ts";
import { writeWhileSignedIn } from "../people.ts";
import type { SignedInUser } from "../people.ts";
import { endLostDesigns } from "./change-designs.ts";
import { readDesignLimits } from "./design-limits.ts";
import { readTaste } from "./taste-profiles.ts";

export type Start = "started" | "known" | "ended" | "gone" | "one-at-a-time" | "too-many" | "signed-out" | typeof BUSY;

export async function startDesign(user: SignedInUser, design: NewDesign): Promise<Start> {
  return writeWhileSignedIn(user, async () => {
    await endLostDesigns(user.id);
    const known = await currentDatabase()
      .selectFrom("designs")
      .select("state")
      .where("user_id", "=", user.id)
      .where("id", "=", design.id)
      .executeTakeFirst();
    if (known) {
      return known.state === "cancelled" ? "ended" : "known";
    }
    const order = await writeOrder(user.id, design);
    return order ? ((await findRefusal(user.id)) ?? add(user, design, order)) : "gone";
  });
}

async function writeOrder(userId: string, { fable: id, room, startOver }: NewDesign): Promise<DesignOrder | null> {
  const fable = await getFable(userId, id);
  const taste = await readTaste({ userId, id });
  return fable && { floors: floorsOf(fable), taste: taste?.answers ?? NO_ANSWERS, room, startOver };
}

function floorsOf({ house, plan, arrangement }: Fable): DesignOrder["floors"] {
  const { name = "", storey = 0, otherFloors = [] } = house ?? {};
  return [
    { name, storey, plan, arrangement },
    ...otherFloors.map((floor) => ({
      name: floor.name,
      storey: floor.storey,
      plan: floor.plan,
      arrangement: floor.arrangement,
    })),
  ];
}

async function findRefusal(userId: string): Promise<"one-at-a-time" | "too-many" | null> {
  const { rows } = await sql<{ open: number; today: number }>`
    SELECT count(*) FILTER (WHERE state IN ('waiting', 'asking')) AS open,
      count(*) FILTER (WHERE EXISTS (
        SELECT FROM claude_calls AS call WHERE call.question_id = design.id AND call.user_id = design.user_id
      )) AS today
    FROM designs AS design
    WHERE user_id = ${userId}
      AND (state IN ('waiting', 'asking') OR asked_at > clock_timestamp() - interval '1 day')
  `.execute(currentDatabase());
  const { open = 0, today = 0 } = rows[0] ?? {};
  if (open > 0) {
    return "one-at-a-time";
  }
  return today >= readDesignLimits().designsPerDay ? "too-many" : null;
}

async function add(user: SignedInUser, { id, fable }: NewDesign, order: DesignOrder): Promise<"started"> {
  const database = currentDatabase();
  await database.deleteFrom("design_papers").where("user_id", "=", user.id).execute();
  await database.insertInto("designs").values({ user_id: user.id, id, session_id: user.sessionId }).execute();
  await database
    .insertInto("design_papers")
    .values({ user_id: user.id, design_id: id, fable_id: fable, design_order: JSON.stringify(order) })
    .execute();
  return "started";
}
