import { z } from "zod";

import { MAX_FLOORS } from "../../../../../../lib/fable.ts";
import { idSchema } from "../../../../../../lib/id.ts";
import { findTaskAnswer } from "../../../../../../server/readings/reading-answer.ts";
import { failNoReading } from "../../../../../../server/readings/replies.ts";
import { requireUser } from "../../../../../../server/requests.ts";

export const runtime = "nodejs";

const taskSchema = z.object({ id: idSchema, position: z.coerce.number().pipe(z.int().min(0).max(MAX_FLOORS)) });

type Context = { params: Promise<{ id: string; position: string }> };

export async function GET(request: Request, { params }: Context): Promise<Response> {
  const user = await requireUser(request);
  if (user instanceof Response) {
    return user;
  }
  const { data: task } = taskSchema.safeParse(await params);
  const answer = task && (await findTaskAnswer({ userId: user.id, readingId: task.id, position: task.position }));
  return answer ? Response.json(answer, { headers: { "cache-control": "private, no-store" } }) : failNoReading();
}
