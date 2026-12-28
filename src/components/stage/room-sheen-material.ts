import { MeasuredMaterial } from "./indoor-light/measured-material.ts";
import { RoomSheen, sheenBoost } from "./room-sheen.ts";

export class RoomSheenMaterial extends MeasuredMaterial {
  protected readonly boost = sheenBoost.rgb;
  protected override readonly Lighting = RoomSheen;
}
