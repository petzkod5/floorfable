import { BufferGeometry, Color, Material, Mesh, Scene } from "three";
import type { DirectionalLight, MeshStandardMaterial, Object3D, PointLight, Vector3 } from "three";

import type { Slab } from "../../../lib/plan/roof.ts";
import { FurnitureMaterial } from "../furniture-material.ts";
import type { PhotoLight } from "../ground-material.ts";
import { findSun } from "../indoor-light/daylight-now.ts";
import { CEILING_GLOW } from "./indoors.ts";
import { photoLamps, splitByFinish } from "./photo-furniture.ts";
import { fadingGround } from "./photo-ground.ts";
import type { Fade } from "./photo-ground.ts";
import { isSun, surroundingLight } from "./photo-light.ts";
import { letsSunThrough, toPhotoMaterial } from "./photo-materials.ts";
import { createOneWayRoof } from "./photo-roof.ts";
import { CEILING_LAMPS, CEILINGS, CONTACT_SHADOW, GROUND } from "./scene-parts.ts";

type Shape = Mesh<BufferGeometry, MeshStandardMaterial>;
type Setting = { roof: Slab[]; eye: Vector3; fade: Fade | null; exposure: number };
export type PhotoScene = { scene: Scene; isIndoors: boolean; dispose: () => void };

export function prepareScene(live: Scene, { roof, eye, fade, exposure }: Setting): PhotoScene {
  live.updateMatrixWorld();
  const scene = new Scene();
  const { sky, fromAbove } = surroundingLight(live);
  const light = { exposure, onGround: sunOnGround(live).add(fromAbove) };
  scene.environment = sky;
  scene.background = live.background;
  let isIndoors = false;

  live.traverseVisible((thing) => {
    if (isSun(thing)) {
      const sun = copySun(thing);
      scene.add(sun, sun.target);
      return;
    }
    for (const lamp of lampsIn(thing)) {
      scene.add(lamp);
    }
    for (const copy of copyShapes(thing, light)) {
      scene.add(copy);
      isIndoors ||= isCeiling(thing);
      if (isCeiling(thing) || thing.name === CEILING_LAMPS) {
        copy.material.emissive.add(fromAbove.clone().multiplyScalar(CEILING_GLOW).multiply(paintOn(copy)));
      }
      if (fade && thing.name === GROUND) {
        fadeOut(copy, eye, fade);
      }
    }
  });

  if (roof.length > 0 && !isIndoors) {
    scene.add(createOneWayRoof(roof, fromAbove));
  }
  return { scene, isIndoors, dispose: () => disposeOf(scene) };
}

function isCeiling({ parent }: Object3D): boolean {
  return parent?.name === CEILINGS;
}

function lampsIn(thing: Object3D): PointLight[] {
  return isPlainMesh(thing) && thing.material instanceof FurnitureMaterial ? photoLamps(thing) : [];
}

function paintOn({ geometry }: Shape): Color {
  const paint = new Color();
  return geometry.hasAttribute("color") ? paint.fromBufferAttribute(geometry.getAttribute("color"), 0) : paint;
}

function sunOnGround(live: Scene): Color {
  const { toward, color } = findSun(live);
  return new Color(...color).multiplyScalar(Math.max(0, toward[1]) / Math.PI);
}

function copySun(sun: DirectionalLight): DirectionalLight {
  const copy = sun.clone();
  copy.castShadow = false;
  copy.position.setFromMatrixPosition(sun.matrixWorld);
  copy.target.position.setFromMatrixPosition(sun.target.matrixWorld);
  return copy;
}

function copyShapes(thing: Object3D, light: PhotoLight): Shape[] {
  if (!isPlainMesh(thing) || thing.name === CONTACT_SHADOW || !thing.geometry.hasAttribute("position")) {
    return [];
  }
  if (thing.material instanceof FurnitureMaterial) {
    const look = { relief: thing.material.relief, exposure: light.exposure };
    return splitByFinish(thing.geometry, look).map(({ geometry, material, hidesLight }) => {
      const shape = place(geometry, material, thing);
      shape.visibleToShadowRays = hidesLight;
      return shape;
    });
  }
  const material = toPhotoMaterial(thing.material, light);
  return material ? [place(standUp(thing.geometry.clone()), material, thing)] : [];
}

function isPlainMesh(thing: Object3D): thing is Mesh<BufferGeometry, Material> {
  return thing instanceof Mesh && thing.geometry instanceof BufferGeometry && thing.material instanceof Material;
}

function place(geometry: BufferGeometry, material: MeshStandardMaterial, { matrixWorld }: Object3D): Shape {
  const shape = new Mesh(geometry, material);
  shape.matrixAutoUpdate = false;
  shape.matrix.copy(matrixWorld);
  shape.visibleToShadowRays = !letsSunThrough(material);
  return shape;
}

function standUp(geometry: BufferGeometry): BufferGeometry {
  if (!geometry.hasAttribute("risen")) {
    return geometry;
  }
  const places = geometry.getAttribute("position");
  const risen = geometry.getAttribute("risen");
  for (let corner = 0; corner < places.count; corner++) {
    places.setY(corner, places.getY(corner) * risen.getX(corner));
  }
  return geometry.deleteAttribute("risen");
}

function fadeOut(ground: Shape, eye: Vector3, fade: Fade): void {
  ground.geometry.dispose();
  ground.geometry = fadingGround(eye, fade).translate(0, ground.matrix.elements[13], 0);
  ground.matrix.identity();
  ground.material.transparent = true;
  ground.material.vertexColors = true;
}

function disposeOf(scene: Scene): void {
  scene.environment?.dispose();
  scene.traverse((thing) => {
    if (isPlainMesh(thing)) {
      thing.geometry.dispose();
      thing.material.dispose();
    }
  });
}
