import { findPanes } from "./panes.ts";
import type { RoomInFloor } from "./room-in-floor.ts";
import { WallChoice } from "./wall-choice.ts";
import { WallReflection } from "./wall-reflection.ts";
import type { Shot } from "./wall-reflection.ts";
import { findWallsInView } from "./walls-in-view.ts";
import type { Storey } from "./walls-in-view.ts";

type Surroundings = { storey: Storey; darkness: number; delta: number; isMoving: boolean };

const DARK_ENOUGH = 0.02;
const SHARE_WHILE_MOVING = 0.7;

export class WallMirroring {
  private readonly choice = new WallChoice();
  private readonly reflection: WallReflection;

  constructor(floors: RoomInFloor) {
    this.reflection = new WallReflection(floors);
  }

  hide(): void {
    this.reflection.blend(0, 0);
  }

  update(shot: Shot, { storey, darkness, delta, isMoving }: Surroundings): { isSettled: boolean } {
    const { choice, reflection } = this;
    shot.scene.updateMatrixWorld();
    shot.camera.updateMatrixWorld();
    const panes = findPanes(shot.scene, darkness > DARK_ENOUGH);
    if (panes.length > 0) {
      reflection.prepare(shot, panes);
    }
    const progress = choice.follow(findWallsInView(panes, shot.camera, storey), delta);
    if (choice.wall && choice.strength > 0) {
      reflection.draw(shot, choice.wall, isMoving ? SHARE_WHILE_MOVING : 1);
      reflection.blend(choice.strength, darkness);
    } else {
      reflection.showOn([]);
    }
    return progress;
  }

  dispose(): void {
    this.reflection.dispose();
  }
}
