import {
  BackSide,
  BoxGeometry,
  BufferAttribute,
  Color,
  DirectionalLight,
  GridHelper,
  Group,
  HemisphereLight,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Raycaster,
  Scene,
  ShaderMaterial,
  Vector3,
} from "three";
import type { Material, Object3D } from "three";
import { describe, expect, it } from "vitest";

import { WALL_HEIGHT } from "../../../lib/plan/walls.ts";
import { prepareScene } from "./prepare-scene.ts";
import type { PhotoScene } from "./prepare-scene.ts";
import { CEILINGS } from "./scene-parts.ts";

const roof = [{ x: -2, z: -2, width: 4, depth: 4 }];
const eye = new Vector3(0.3, 1.6, 0.1);
const UP = new Vector3(0, 1, 0);
const DOWN = new Vector3(0, -1, 0);

function photograph(...things: Object3D[]): PhotoScene {
  const live = new Scene().add(new HemisphereLight("#ffffff", "#ffffff", 1), ...things);
  return prepareScene(live, { roof, eye, fade: null });
}

function block(material: Material): Mesh {
  return new Mesh(new BoxGeometry(), material);
}

function ceilings(): Group {
  const group = new Group();
  group.name = CEILINGS;
  const ceiling = new Mesh(new PlaneGeometry(4, 4).rotateX(Math.PI / 2), new MeshStandardMaterial());
  return group.add(ceiling.translateY(WALL_HEIGHT));
}

function onlyMaterial({ scene }: PhotoScene): MeshStandardMaterial {
  const material = shapesIn(scene)[0]?.material;
  if (!(material instanceof MeshStandardMaterial)) {
    throw new TypeError("The photo has no such material.");
  }
  return material;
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

  it("lights the rooms from above in place of the sky it hides", () => {
    const { emissive, side } = onlyMaterial(photograph());

    expect(side).toBe(BackSide);
    expect(emissive.r).toBeCloseTo(1 / Math.PI, 2);
  });

  it("is solid and unlit while walking, under ceilings that glow a little", () => {
    const photo = photograph(ceilings());
    const [ceiling, closed] = shapesIn(photo.scene).map(({ material }) => material);

    expect(photo.isIndoors).toBe(true);
    expect(hits(photo, eye, UP)).toBe(2);
    expect(ceiling).toHaveProperty("emissive.r", expect.closeTo(0.15 / Math.PI, 2));
    expect(closed).toHaveProperty("emissive.r", 0);
  });

  it("lets a painted ceiling glow in its own color", () => {
    const group = ceilings();
    for (const ceiling of group.children.filter(isMesh)) {
      const corners = ceiling.geometry.getAttribute("position").count;
      const red = Array.from({ length: corners }, () => [1, 0, 0]).flat();
      ceiling.geometry.setAttribute("color", new BufferAttribute(new Float32Array(red), 3));
    }
    const [ceiling] = shapesIn(photograph(group).scene).map(({ material }) => material);

    expect(ceiling).toHaveProperty("emissive.r", expect.closeTo(0.15 / Math.PI, 2));
    expect(ceiling).toHaveProperty("emissive.g", 0);
  });
});

describe("the photo's materials", () => {
  it("swaps a reflecting floor for an ordinary glossy one and leaves the live one alone", () => {
    const floor = new MeshStandardMaterial({ color: "#aa8866", roughness: 0.8 });
    floor.defines = { ...floor.defines, REFLECTS: "0.5" };
    const copy = onlyMaterial(photograph(block(floor)));

    expect(copy).not.toBe(floor);
    expect(copy.color).toStrictEqual(new Color("#aa8866"));
    expect(copy.roughness).toBeCloseTo(0.45);
    expect(copy.defines).not.toHaveProperty("REFLECTS");
    expect(floor.roughness).toBe(0.8);
  });

  it("keeps the roughness of materials that reflect nothing", () => {
    const matt = new MeshStandardMaterial({ roughness: 0.7 });

    expect(onlyMaterial(photograph(block(matt))).roughness).toBe(0.7);
  });

  it("leaves out unseen shadow casters, shaders and hidden things", () => {
    const hidden = block(new MeshStandardMaterial());
    hidden.visible = false;
    const { scene } = photograph(
      block(new MeshStandardMaterial({ colorWrite: false })),
      block(new ShaderMaterial()),
      hidden,
    );

    expect(shapesIn(scene)).toHaveLength(1);
  });

  it("lets sunlight through glass but not through walls", () => {
    const glass = block(new MeshStandardMaterial({ transparent: true, depthWrite: false }));
    const { scene } = photograph(glass, block(new MeshStandardMaterial()));

    expect(shapesIn(scene).slice(0, 2)).toMatchObject([{ visibleToShadowRays: false }, { visibleToShadowRays: true }]);
  });
});

describe("the photo's shapes and lights", () => {
  it("copies shapes, with walls as high as they stand", () => {
    const wall = block(new MeshStandardMaterial());
    const corners = wall.geometry.getAttribute("position").count;
    wall.geometry.setAttribute("risen", new BufferAttribute(new Float32Array(corners).fill(0.5), 1));
    const [copy] = shapesIn(photograph(wall).scene);
    copy?.geometry.computeBoundingBox();

    expect(copy?.geometry.boundingBox?.max.y).toBeCloseTo(0.25);
    expect(wall.geometry.hasAttribute("risen")).toBe(true);
  });

  it("draws the mat's lines as strips that face up", () => {
    const { scene } = prepareScene(new Scene().add(new GridHelper(2, 2)), { roof: [], eye, fade: null });
    const photo = { scene, isIndoors: false, dispose: () => null };

    expect(hits(photo, new Vector3(0.5, 1, 0), DOWN)).toBeGreaterThan(0);
    expect(hits(photo, new Vector3(0, 1, 0.5), DOWN)).toBeGreaterThan(0);
  });

  it("keeps only the sun as a light, where it stands", () => {
    const sun = new DirectionalLight();
    sun.castShadow = true;
    sun.position.set(3, 4, 5);
    const lights = photograph(sun, new DirectionalLight()).scene.children.filter(
      (thing) => thing instanceof DirectionalLight,
    );

    expect(lights.map(({ position }) => position.toArray())).toStrictEqual([[3, 4, 5]]);
  });
});
