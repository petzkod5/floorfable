import { BoxGeometry, Group, Mesh } from "three";

import type { ShownCabinet } from "../../../lib/plan/furniture/catalog.ts";
import type { MirrorMaterial } from "../mirror-material.ts";
import type { PieceMove } from "../piece-moves.ts";
import { mirrorPanes } from "./mirrored-doors.ts";

export class CabinetMirror extends Group {
  private readonly panes: Mesh<BoxGeometry>[];
  private readonly usualBottom: number;

  constructor(cabinet: ShownCabinet, silver: MirrorMaterial) {
    super();
    this.usualBottom = cabinet.bottom;
    this.panes = mirrorPanes(cabinet, cabinet.hinge).map(({ x, y, z, width, height, depth }) => {
      const pane = new Mesh(new BoxGeometry(width, height, depth), silver);
      pane.position.set(x, y, z);
      return pane;
    });
    this.add(...this.panes);
    this.moveTo(cabinet);
  }

  moveTo({ at, angle, bottom, isHidden = false }: Omit<PieceMove, "floor" | "index">): void {
    this.position.set(at.x, bottom ?? this.usualBottom, at.z);
    this.rotation.set(0, angle, 0);
    this.visible = !isHidden;
  }

  disposeShapes(): void {
    for (const { geometry } of this.panes) {
      geometry.dispose();
    }
  }
}
