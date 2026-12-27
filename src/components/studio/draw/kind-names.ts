import type { RoomKind } from "../../../lib/plan/schema.ts";
import { roomKindSchema } from "../../../lib/plan/schema.ts";

export const KIND_NAMES: Record<RoomKind, string> = {
  living: "Living room",
  dining: "Dining room",
  kitchen: "Kitchen",
  bedroom: "Bedroom",
  bathroom: "Bathroom",
  hallway: "Hall",
  closet: "Closet",
  laundry: "Laundry",
  office: "Office",
  garage: "Garage",
  outdoor: "Terrace",
  other: "Room",
};

export function kindFrom(value: string): RoomKind {
  return roomKindSchema.safeParse(value).data ?? "other";
}
