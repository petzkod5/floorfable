import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import { FURNITURE_TYPES } from "../src/lib/plan/furniture/catalog.ts";
import { pictureOf } from "../src/lib/plan/furniture/picture-of.ts";
import { drawModel } from "./furniture/draw-model.ts";
import { savePicture } from "./furniture/save-picture.ts";

const MODELS = "public/furniture/models.json";
const FOLDER = "public/furniture/pictures";

Object.assign(globalThis, { ProgressEvent: Event });
const { scene } = await new GLTFLoader().parseAsync(await readFile(MODELS, "utf8"), "");
await mkdir(FOLDER, { recursive: true });
await Promise.all(
  FURNITURE_TYPES.map(async (type) =>
    writeFile(
      path.join(FOLDER, path.basename(pictureOf(type))),
      await savePicture(drawModel(scene.getObjectByName(type))),
    ),
  ),
);
console.info(`Wrote ${FURNITURE_TYPES.length} pictures to ${FOLDER}.`);
