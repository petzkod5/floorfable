import process from "node:process";
import { parseArgs } from "node:util";

import { consoleLogger as log } from "../log.ts";
import { message } from "../message.ts";
import { stopSignal } from "../shutdown.ts";
import { CatalogClient } from "./catalog-client.ts";
import { ComfyUi } from "./comfyui/client.ts";
import { createGenerators } from "./comfyui/generators.ts";
import { loadModellerConfig } from "./config.ts";
import { loadPicture } from "./load-picture.ts";
import { Modeller } from "./modeller.ts";

export async function runModeller(): Promise<void> {
  const { once: isOnce = false } = parseArgs({ options: { once: { type: "boolean" } } }).values;
  const { catalogUrl, token, comfyUrl, batchSize } = loadModellerConfig();
  const signal = stopSignal(log);
  const catalog = new CatalogClient({ baseUrl: catalogUrl, token });
  const generators = createGenerators(new ComfyUi(comfyUrl));
  const modeller = new Modeller({ catalog, generators, loadPicture, batchSize, log, signal });
  log.info(`Making 3D models for ${catalogUrl} with ComfyUI at ${comfyUrl}, ${batchSize} products at a time.`);
  if (!isOnce) {
    await modeller.run();
    return;
  }
  try {
    await modeller.runUntilEmpty();
  } catch (error) {
    log.error(message(error));
    process.exitCode = 1;
  }
}
