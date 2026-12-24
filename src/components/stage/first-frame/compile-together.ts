import type { EffectComposer, Pass } from "postprocessing";
import { BufferAttribute, BufferGeometry, Mesh, Scene } from "three";
import type { Camera, Material, WebGLRenderer, WebGLRenderTarget } from "three";

import { findMaterials } from "./find-materials.ts";

type Drawing = { scene: Scene; onto: WebGLRenderTarget | null };

export async function compileScene(composer: EffectComposer, scene: Scene, camera: Camera): Promise<void> {
  await compile(composer.getRenderer(), camera, { scene, onto: composer.inputBuffer });
}

export async function compileSteps(composer: EffectComposer, camera: Camera): Promise<void> {
  const steps = composer.passes.flatMap((pass) => [...findMaterials(pass)]);
  const last = new Set(composer.passes.flatMap((pass) => materialForScreen(pass)));
  const onScreen = steps.filter((material) => last.has(material));
  const between = steps.filter((material) => !last.has(material));
  const renderer = composer.getRenderer();
  await Promise.all([
    compile(renderer, camera, { scene: coverWith(between), onto: composer.inputBuffer }),
    compile(renderer, camera, { scene: coverWith(onScreen), onto: null }),
  ]);
}

function materialForScreen(pass: Pass): Material[] {
  return pass.renderToScreen ? [pass.fullscreenMaterial] : [];
}

function coverWith(materials: Material[]): Scene {
  const triangle = new BufferGeometry();
  triangle.setAttribute("position", new BufferAttribute(new Float32Array(9), 3));
  triangle.setAttribute("uv", new BufferAttribute(new Float32Array(6), 2));
  const scene = new Scene();
  for (const material of materials) {
    scene.add(new Mesh(triangle, material));
  }
  return scene;
}

async function compile(renderer: WebGLRenderer, camera: Camera, { scene, onto }: Drawing): Promise<void> {
  const before = renderer.getRenderTarget();
  renderer.setRenderTarget(onto);
  const compiled = renderer.compileAsync(scene, camera);
  renderer.setRenderTarget(before);
  await compiled;
}
