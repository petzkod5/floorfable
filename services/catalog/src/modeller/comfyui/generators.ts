import type { Brief, Generated, Generator, Pose } from "../generator.ts";
import { readBaseColour } from "../mesh/read-glb.ts";
import type { ComfyUi, Outputs, SavedFile } from "./client.ts";
import { buildWorkflow, CUTOUT_OUTPUT, SETTINGS, SHAPE_OUTPUT, WEIGHTS } from "./workflow.ts";
import type { ModelName } from "./workflow.ts";

type Kind = { name: string; model: ModelName; pose: Pose };

const KINDS: readonly Kind[] = [
  { name: "trellis-2", model: "trellis2", pose: "facing-front" },
  { name: "pixal3d", model: "pixal3d", pose: "as-photographed" },
];

export function createGenerators(comfyUi: ComfyUi): Generator[] {
  return KINDS.map(({ name, model, pose }) => ({
    name,
    pose,
    checkReady: async (signal) => {
      await comfyUi.readVersion(signal);
    },
    generate: async (brief) => generate(comfyUi, model, brief),
    unload: async () => comfyUi.unload(),
  }));
}

async function generate(comfyUi: ComfyUi, model: ModelName, { picture, seed, signal }: Brief): Promise<Generated> {
  const version = await comfyUi.readVersion(signal);
  const uploaded = await comfyUi.upload(picture, `floorfable-${model}.png`, signal);
  const workflow = buildWorkflow({ model, picture: uploaded, seed });
  const outputs = await comfyUi.run(workflow, signal);
  const shape = await comfyUi.download(fileFrom(outputs, SHAPE_OUTPUT), signal);
  const cutout = await comfyUi.download(fileFrom(outputs, CUTOUT_OUTPUT), signal);
  return {
    shape,
    texture: readBaseColour(shape),
    cutout,
    version: `${WEIGHTS[model]} on ComfyUI ${version}`,
    seed,
    settings: SETTINGS,
  };
}

function fileFrom(outputs: Outputs, node: string): SavedFile {
  const file = outputs.get(node);
  if (!file) {
    throw new Error(`ComfyUI finished without a file from ${node}.`);
  }
  return file;
}
