import { requireSetting } from "../../src/server/env.ts";
import { becomeFirstAdmin } from "./first-admin.ts";
import { imitateServices } from "./imitated-services.ts";
import { readPlan } from "./read-plan.ts";

const imitated = await imitateServices(requireSetting("ADMIN_EMAILS"));
try {
  const visitor = await becomeFirstAdmin();
  console.info("The first super admin can open Admin.");
  const rooms = await readPlan(visitor);
  console.info(
    `A plan was read with ${imitated.countCalls()} call to the imitated Claude. Rooms: ${rooms.join(", ")}.`,
  );
} finally {
  imitated.close();
}
