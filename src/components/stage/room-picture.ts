import { createContext } from "react";
import type { DataTexture } from "three";
import { HDRLoader } from "three/addons/loaders/HDRLoader.js";

import { ROOM_LIGHT_URL } from "../../lib/materials.ts";

export const HasRoomPicture = createContext(false);

let known: Promise<DataTexture> | null = null;

export async function loadRoomPicture(): Promise<DataTexture | null> {
  known ??= new HDRLoader().loadAsync(ROOM_LIGHT_URL);
  try {
    return await known;
  } catch (error) {
    console.warn("The rooms reflect nothing, because the picture they reflect couldn't be loaded.", error);
    known = null;
    return null;
  }
}
