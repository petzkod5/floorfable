import { createMaterialsFolder } from "./materials/files.ts";
import { makeRoom } from "./materials/room.ts";

await createMaterialsFolder();
await makeRoom();
