import {
  BoxGeometry,
  BufferAttribute,
  Color,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  Raycaster,
  Scene,
  Vector3,
} from "three";
import type { Material, Object3D } from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { describe, expect, it } from "vitest";

import { FINISH_NAMES, FINISHES } from "../../../lib/finishes.ts";
import type { Finish } from "../../../lib/finishes.ts";
import { SURFACES } from "../../../lib/materials.ts";
import { FurnitureMaterial } from "../furniture-material.ts";
import { createRoomInFloor } from "../reflections/room-in-floor.ts";
import { SurfaceMaterial } from "../surface-material.ts";
import { createDot } from "../surface-textures.ts";
import { prepareScene } from "./prepare-scene.ts";
import type { PhotoScene } from "./prepare-scene.ts";

const roof = [{ x: -2, z: -2, width: 4, depth: 4 }];
const eye = new Vector3(0.3, 1.6, 0.1);
const UP = new Vector3(0, 1, 0);
const DOWN = new Vector3(0, -1, 0);

function photograph(...things: Object3D[]): PhotoScene {
  const live = new Scene().add(new HemisphereLight("#ffffff", "#ffffff", 1), ...things);
  return prepareScene(live, { roof, eye, fade: null, exposure: 1 });
}

function block(material: Material): Mesh {
  return new Mesh(new BoxGeometry(), material);
}

function onlyMaterial({ scene }: PhotoScene): MeshStandardMaterial {
  return standardMaterial(shapesIn(scene)[0]);
}

function standardMaterial(shape: Mesh | undefined): MeshStandardMaterial {
  if (!(shape?.material instanceof MeshStandardMaterial)) {
    throw new TypeError("The photo has no such material.");
  }
  return shape.material;
}

function describeFinish({ roughness, metalness }: Finish): string {
  return `${roughness} rough, ${metalness} metal`;
}

function shapesIn(scene: Scene): Mesh[] {
  return scene.children.filter(isMesh);
}

function isMesh(thing: Object3D): thing is Mesh {
  return thing instanceof Mesh;
}

function hits({ scene }: PhotoScene, from: Vector3, toward: Vector3): number {
  scene.updateMatrixWorld();
  return new Raycaster(from, toward).intersectObjects(shapesIn(scene)).length;
}

describe("the photo's roof", () => {
  it("lets the camera see in from above but keeps the sun out of the rooms", () => {
    const photo = photograph();

    expect(photo.isIndoors).toBe(false);
    expect(hits(photo, new Vector3(0.3, 10, 0.1), DOWN)).toBe(0);
    expect(hits(photo, eye, UP)).toBe(1);
  });
});

describe("the photo's materials", () => {
  it("swaps a reflecting floor for an ordinary glossy one and leaves the live one alone", () => {
    const dots = {
      color: createDot(255, 255, 255),
      normal: createDot(128, 128, 255),
      roughness: createDot(0, 255, 0),
      averageRoughness: 1,
    };
    const floor = new SurfaceMaterial(dots, SURFACES.oak);
    floor.setValues({ color: "#aa8866", roughness: 0.8 });
    floor.reflect({ room: createRoomInFloor(), strongest: 0.5 });
    const copy = onlyMaterial(photograph(block(floor)));

    expect(copy.map).toBe(dots.color);
    expect(copy.color).toStrictEqual(new Color("#aa8866"));
    expect(copy.roughness).toBeCloseTo(0.45);
    expect(floor.roughness).toBe(0.8);
  });

  it("shows every finish of the furniture", () => {
    const pieces = FINISH_NAMES.map((_, index) => {
      const shape = new BoxGeometry().toNonIndexed();
      const finish = new Float32Array(shape.getAttribute("position").count).fill(index);
      return shape.setAttribute("finish", new BufferAttribute(finish, 1));
    });
    const photo = photograph(new Mesh(mergeGeometries(pieces), new FurnitureMaterial(null)));
    const shown = shapesIn(photo.scene).map((shape) => describeFinish(standardMaterial(shape)));

    expect(shown).toStrictEqual(expect.arrayContaining(FINISH_NAMES.map((name) => describeFinish(FINISHES[name]))));
  });
});
