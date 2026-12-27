import { becomeFirstAdmin } from "./first-admin.ts";
import { imitateServices } from "./imitated-services.ts";
import { readPlan } from "./read-plan.ts";

const imitated = await imitateServices();
try {
  const visitor = await becomeFirstAdmin();
  console.info("The first super admin can open Admin.");
  const rooms = await readPlan(visitor);
  console.info(
    `A plan was read with ${imitated.tally().calls} call to the imitated Claude. Rooms: ${rooms.join(", ")}.`,
  );
} finally {
  imitated.close();
}
