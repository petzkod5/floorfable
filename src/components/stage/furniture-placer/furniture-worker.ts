import { furnishHouse } from "../../../lib/house/furnish-house.ts";
import { bareHouseSchema } from "./messages.ts";

globalThis.addEventListener("message", ({ data }: MessageEvent<unknown>) => {
  globalThis.postMessage(furnishHouse(bareHouseSchema.parse(data)), { transfer: [] });
});
