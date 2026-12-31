import { DoubleSide } from "three";

import { floorFor, SURFACE_OF, SURFACES } from "../../lib/materials.ts";
import type { Finish } from "../../lib/plan/flooring/flooring.ts";
import type { RoomKind } from "../../lib/plan/schema.ts";
import type { Covering, Coverings } from "./coverings.ts";
import type { RoomInFloor } from "./reflections/room-in-floor.ts";
import type { SurfaceMaterial } from "./surface-material.ts";

export class FloorCoverings {
  private readonly coverings: Coverings;
  private readonly room: RoomInFloor;
  private readonly usual: Covering[];
  private readonly chosen = new Map<string, Covering>();
  private isReflecting = false;

  constructor(coverings: Coverings, room: RoomInFloor, kinds: RoomKind[]) {
    this.coverings = coverings;
    this.room = room;
    const names = [...new Set(kinds.map((kind) => floorFor(kind)))];
    this.usual = names.map((name) => coverings.cover(name, SURFACES[name].plain, { side: DoubleSide }));
  }

  get canReflect(): boolean {
    return [...this.usual, ...this.chosen.values()].some((covering) => isPolished(covering));
  }

  materialFor(kind: RoomKind, finish: Finish | null = null): SurfaceMaterial {
    const floor = finish ? this.chosen.get(keyOf(finish)) : this.usual.find(({ name }) => name === floorFor(kind));
    if (!floor) {
      throw new Error(`These materials were made for a home with no ${finish ? keyOf(finish) : kind}.`);
    }
    return floor.material;
  }

  add(finishes: Finish[]): void {
    for (const finish of finishes) {
      const key = keyOf(finish);
      if (!this.chosen.has(key)) {
        const covering = this.coverings.cover(SURFACE_OF[finish.material], finish.color, { side: DoubleSide });
        this.chosen.set(key, covering);
        this.polish(covering);
      }
    }
  }

  keepOnly(finishes: Finish[]): void {
    const wanted = new Set(finishes.map((finish) => keyOf(finish)));
    for (const [key, covering] of this.chosen) {
      if (!wanted.has(key)) {
        this.chosen.delete(key);
        this.coverings.drop(covering);
      }
    }
  }

  reflect(isOn: boolean): void {
    this.isReflecting = isOn;
    for (const covering of [...this.usual, ...this.chosen.values()]) {
      this.polish(covering);
    }
  }

  private polish(covering: Covering): void {
    const { name, material } = covering;
    const strongest = this.isReflecting && isPolished(covering) ? SURFACES[name].reflects : 0;
    if (strongest !== material.reflects) {
      material.reflect(strongest > 0 ? { room: this.room, strongest } : null);
    }
  }
}

function isPolished({ name }: Covering): boolean {
  return SURFACES[name].reflects > 0;
}

function keyOf({ material, color }: Finish): string {
  return `${material} ${color}`;
}
