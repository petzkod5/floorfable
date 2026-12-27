import type { ArrangedPiece, Arrangement } from "../arrangement.ts";
import { floorToArrange } from "../house/floor-to-arrange.ts";
import type { House } from "../house/house.ts";
import type { Level } from "../house/level.ts";
import { itemAt } from "../item-at.ts";
import { footprint, isBoxInside, outlineOf, overlaps } from "../plan/box.ts";
import type { Box } from "../plan/box.ts";
import { asShown, placeOf, refusalAt, refusalToAdd } from "../plan/furniture/arrange.ts";
import type { FloorToArrange } from "../plan/furniture/arrange.ts";
import { isRug } from "../plan/furniture/catalog.ts";
import { describeRefusal, nameOf } from "../plan/furniture/describe-arranging.ts";
import { Ground } from "../plan/furniture/ground.ts";
import { TALL } from "../plan/furniture/room-to-furnish.ts";
import { spaceToUse } from "../plan/furniture/space-to-use.ts";
import { limitsOn } from "./room-limits.ts";
import type { RoomLimits } from "./room-limits.ts";

type SpaceInUse = { name: string; box: Box };

export class DesignedFloor {
  readonly #floor: FloorToArrange;
  readonly #level: Level;
  readonly #ground: Ground;
  readonly #limits: RoomLimits;
  readonly #inUse: SpaceInUse[];
  #pieces: ArrangedPiece[];

  constructor(house: House, level: Level, kept: ArrangedPiece[]) {
    this.#floor = floorToArrange(house, level);
    this.#level = level;
    this.#pieces = kept;
    this.#limits = limitsOn(house, level);
    this.#ground = new Ground(level.placed);
    const shown = kept.map((piece) => ({ name: nameOf(piece), standing: asShown(piece, this.#floor) }));
    for (const { standing } of shown) {
      if (!isRug(standing)) {
        this.#ground.tryToPlace([footprint(standing)]);
      }
    }
    this.#inUse = shown.flatMap(({ name, standing }) => {
      const box = standing.type === "product" ? null : spaceToUse(standing);
      return box ? [{ name, box }] : [];
    });
  }

  get arrangement(): Arrangement {
    return { version: 1, pieces: this.#pieces };
  }

  tryToPlace(piece: ArrangedPiece, room: number): string | null {
    const problem = this.#problemWith(piece, room);
    if (problem === null) {
      this.#pieces = [...this.#pieces, piece];
    }
    return problem;
  }

  #problemWith(piece: ArrangedPiece, room: number): string | null {
    const floor = { ...this.#floor, onShow: this.arrangement };
    const refusal = refusalToAdd(floor) ?? refusalAt(floor, piece, placeOf(piece, floor));
    if (refusal) {
      return describeRefusal(refusal, piece);
    }
    const { rooms } = this.#level.placed;
    const standing = asShown(piece, floor);
    const box = footprint(standing);
    if (!isBoxInside(box, outlineOf(itemAt(rooms, room).corners))) {
      return "That isn't inside the room";
    }
    return isRug(standing) ? null : this.#problemAt(box, room, standing.height);
  }

  #problemAt(box: Box, room: number, height: number): string | null {
    const { doors, windows } = this.#limits;
    if (doors(itemAt(this.#level.placed.rooms, room)).some((door) => overlaps(box, door))) {
      return "That blocks a door, a passage or the stairs";
    }
    if (height > TALL && windows.some((window) => overlaps(box, window))) {
      return "That is too tall to stand in front of a window";
    }
    const used = this.#inUse.find((space) => overlaps(box, space.box));
    if (used) {
      return `That takes the space needed to use the ${used.name}`;
    }
    return this.#ground.tryToPlace([box]) ? null : "That leaves part of the home out of reach";
  }
}
