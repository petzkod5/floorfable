import {
  Color,
  DirectionalLight,
  HemisphereLight,
  MathUtils,
  OrthographicCamera,
  Scene,
  Sphere,
  Vector3,
  WebGLRenderer,
} from "three";

import { UndrawableError } from "../../model-files/undrawable-error.ts";
import { boxAround, turnModel } from "./draft-model.ts";
import type { DraftModel } from "./draft-model.ts";

export type Angles = { around: number; above: number };
export type ModelView = { quarterTurns: number; angles: Angles };

const MARGIN = 1.04;
const PAPER = "#e9eaec";

export class ModelDrawer {
  private renderer: WebGLRenderer | null = null;
  private readonly scene = new Scene();
  private readonly camera = new OrthographicCamera();
  private readonly lamp = new DirectionalLight("#ffffff", 1.6);

  constructor() {
    this.scene.background = new Color(PAPER);
    this.scene.add(new HemisphereLight("#ffffff", "#8f8f8f", 2.2), this.lamp, this.lamp.target);
  }

  draw(canvas: HTMLCanvasElement, model: DraftModel, { quarterTurns, angles }: ModelView): void {
    const renderer = this.openRenderer();
    const { width, height } = canvas;
    turnModel(model, quarterTurns);
    this.scene.add(model.root);
    this.aim(boxAround(model.root).getBoundingSphere(new Sphere()), angles, width / height);
    renderer.setSize(width, height, false);
    renderer.render(this.scene, this.camera);
    this.scene.remove(model.root);
    canvas.getContext("2d")?.drawImage(renderer.domElement, 0, 0);
  }

  dispose(): void {
    this.renderer?.dispose();
    this.renderer?.forceContextLoss();
    this.renderer = null;
  }

  openRenderer(): WebGLRenderer {
    if (this.renderer?.getContext().isContextLost() === true) {
      this.dispose();
    }
    try {
      this.renderer ??= new WebGLRenderer({ antialias: true });
      return this.renderer;
    } catch (error) {
      throw new UndrawableError("3D can't start in this browser right now, so no model can be judged here.", {
        cause: error,
      });
    }
  }

  private aim({ center, radius }: Sphere, { around, above }: Angles, aspect: number): void {
    const { camera, lamp } = this;
    const turn = MathUtils.degToRad(around);
    const tilt = MathUtils.degToRad(above);
    const towards = new Vector3(Math.sin(turn) * Math.cos(tilt), Math.sin(tilt), Math.cos(turn) * Math.cos(tilt));
    const halfWidth = radius * MARGIN * Math.max(aspect, 1);
    const halfHeight = radius * MARGIN * Math.max(1 / aspect, 1);
    camera.up.set(-Math.sin(turn) * Math.sin(tilt), Math.cos(tilt), -Math.cos(turn) * Math.sin(tilt));
    camera.position.copy(center).addScaledVector(towards, 2 * radius);
    camera.lookAt(center);
    Object.assign(camera, { left: -halfWidth, right: halfWidth, top: halfHeight, bottom: -halfHeight });
    Object.assign(camera, { near: 0, far: 4 * radius });
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    lamp.target.position.copy(center);
    lamp.position.copy(camera.localToWorld(new Vector3(-radius, radius, 0)));
  }
}
