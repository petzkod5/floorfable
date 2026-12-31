import type { Segment, Spot } from "./geometry.ts";
import type { WallChoice } from "./saved-plan.ts";
import type { OpeningKind, Pixel, RoomKind } from "./schema.ts";

export type Opening = {
  kind: OpeningKind;
  from: number;
  to: number;
  isFront?: true;
  raised?: { bottom: number; top: number };
};

export type Wall = Segment & {
  length: number;
  thickness: number;
  exterior: boolean;
  extendStart: number;
  extendEnd: number;
  openings: Opening[];
  fromBelow?: Opening[];
  byHand?: WallChoice[];
};

export type Room = { name: string; kind: RoomKind; corners: Spot[]; area: number };

export type Stair = { way: "up" | "down"; path: Spot[]; width: number };

export type Scale = { metersPerPixel: number; source: "measured" | "estimated" };

export type Plan = {
  walls: Wall[];
  rooms: Room[];
  stairs: Stair[];
  width: number;
  depth: number;
  center: Pixel;
  place: Spot | null;
  scale: Scale;
  warnings: string[];
  unplaced: number;
};
