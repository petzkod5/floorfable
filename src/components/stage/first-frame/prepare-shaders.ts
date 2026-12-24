import type { EffectComposer } from "postprocessing";
import type { Camera, Scene } from "three";

import { loadRoomPicture } from "../room-picture.ts";
import { compileScene, compileSteps } from "./compile-together.ts";

type Shown = { composer: EffectComposer; scene: Scene; camera: Camera };

const UNTIL_STEPS_ARE_IN_PLACE = 0;
const LONGEST_WAIT_FOR_ROOM = 500;
const LONGEST_WAIT = 4000;

export async function prepareShaders(shown: Shown): Promise<void> {
  await Promise.race([compileTogether(shown), wait(LONGEST_WAIT)]);
}

async function compileTogether({ composer, scene, camera }: Shown): Promise<void> {
  const canCompileTogether = composer.getRenderer().extensions.has("KHR_parallel_shader_compile");
  await wait(UNTIL_STEPS_ARE_IN_PLACE);
  const steps = canCompileTogether ? compileSteps(composer, camera) : null;
  await Promise.race([loadRoomPicture(), wait(LONGEST_WAIT_FOR_ROOM)]);
  if (canCompileTogether) {
    await Promise.all([steps, compileScene(composer, scene, camera)]);
  }
}

async function wait(milliseconds: number): Promise<void> {
  const { promise, resolve } = Promise.withResolvers<unknown>();
  setTimeout(resolve, milliseconds);
  await promise;
}
