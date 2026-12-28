import { createApi } from "../../src/api/create-api.ts";
import { MemoryCache } from "../../src/cache.ts";
import { CatalogClient } from "../../src/modeller/catalog-client.ts";
import type { Generator } from "../../src/modeller/generator.ts";
import { Modeller } from "../../src/modeller/modeller.ts";
import { IMAGE_BASE } from "./ask.ts";
import { generateCabinet, photographCabinet } from "./fake-cabinet.ts";
import { recordingLog } from "./logs.ts";
import type { World } from "./world.ts";

export class Workshop {
  readonly steps: string[] = [];
  private readonly world: World;
  private readonly photo: ReturnType<typeof photographCabinet>;

  constructor(world: World) {
    this.world = world;
    this.photo = photographCabinet();
  }

  generator(name: string, before?: (signal: AbortSignal) => Promise<unknown>): Generator {
    return {
      name,
      pose: "facing-front",
      checkReady: async () => {
        await Promise.resolve();
      },
      generate: async ({ signal }) => {
        this.steps.push(name);
        await before?.(signal);
        const { cutout } = await this.photo;
        return generateCabinet(cutout);
      },
      unload: async () => {
        await Promise.resolve(this.steps.push("unload"));
      },
    };
  }

  modeller(generators: readonly Generator[], signal = new AbortController().signal): Modeller {
    return new Modeller({
      catalog: this.catalog(),
      generators,
      loadPicture: async () => {
        const { picture } = await this.photo;
        return picture;
      },
      batchSize: 8,
      log: recordingLog(),
      signal,
    });
  }

  private catalog(): CatalogClient {
    const { pool, reader, storage } = this.world;
    const send = createApi({
      store: reader,
      cache: new MemoryCache(),
      cacheTtlMs: 0,
      staleAfterMs: 1000,
      imageBaseUrl: IMAGE_BASE,
      token: "app",
      loopbackOnly: false,
      models: { pool, storage, token: "worker" },
      log: recordingLog(),
    });
    return new CatalogClient({ baseUrl: "http://localhost", token: "worker", send, retryMs: 1 });
  }
}
