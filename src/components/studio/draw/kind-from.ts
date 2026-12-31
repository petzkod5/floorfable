import type { RoomKind } from "../../../lib/plan/schema.ts";
import { roomKindSchema } from "../../../lib/plan/schema.ts";

export function kindFrom(value: string): RoomKind {
  return roomKindSchema.safeParse(value).data ?? "other";
}
