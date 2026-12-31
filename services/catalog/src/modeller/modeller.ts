import { randomInt } from "node:crypto";

import type { Logger } from "../log.ts";
import { message } from "../message.ts";
import { pause } from "../pause.ts";
import { isTable } from "../taxonomy/categories.ts";
import { BrokenModelError } from "./broken-model-error.ts";
import type { CatalogClient, DraftToSend } from "./catalog-client.ts";
import { cleanUp } from "./clean-up.ts";
import type { Raw } from "./clean-up.ts";
import { GeneratorDownError } from "./generator-down-error.ts";
import type { Generator } from "./generator.ts";
import { HeldJob } from "./held-job.ts";
import type { LoadPicture } from "./load-picture.ts";
import { warnAboutOtherOptions } from "./other-options.ts";

export type ModellerOptions = {
  catalog: CatalogClient;
  generators: readonly Generator[];
  loadPicture: LoadPicture;
  batchSize: number;
  log: Logger;
  signal: AbortSignal;
  renewMs?: number;
  idleMs?: number;
};

type Made = Pick<DraftToSend, "files" | "problems">;

const RENEW_MS = 4 * 60_000;
const IDLE_MS = 60_000;
const MAX_SEED = 2 ** 31;

export class Modeller {
  private readonly options: ModellerOptions;

  constructor(options: ModellerOptions) {
    this.options = options;
  }

  async run(): Promise<void> {
    const { signal, idleMs = IDLE_MS } = this.options;
    for await (const claimed of this.batches()) {
      if (claimed === 0) {
        await pause(idleMs, signal);
      }
    }
  }

  async runUntilEmpty(): Promise<void> {
    if ((await this.runBatch()) > 0 && !this.options.signal.aborted) {
      await this.runUntilEmpty();
    }
  }

  async runBatch(): Promise<number> {
    const { catalog, generators, batchSize, log, signal, renewMs = RENEW_MS } = this.options;
    await Promise.all(generators.map(async (generator) => generator.checkReady(signal)));
    signal.throwIfAborted();
    const claimed = await catalog.claim(batchSize);
    const jobs = claimed.map((job) => new HeldJob(job, { catalog, log, signal }));
    const heartbeat = setInterval(() => {
      void Promise.all(jobs.map(async (job) => job.renew()));
    }, renewMs);
    try {
      await Array.fromAsync(generators, async (generator) => this.runGenerator(generator, jobs));
    } finally {
      clearInterval(heartbeat);
      const names = generators.map(({ name }) => name);
      await Promise.all(jobs.map(async (job) => job.settle(names)));
    }
    return jobs.length;
  }

  private async *batches(): AsyncGenerator<number> {
    while (!this.options.signal.aborted) {
      yield this.tryBatch();
    }
  }

  private async tryBatch(): Promise<number> {
    const { signal, log } = this.options;
    try {
      return await this.runBatch();
    } catch (error) {
      if (!signal.aborted) {
        log.error(message(error));
      }
      return 0;
    }
  }

  private async runGenerator(generator: Generator, jobs: readonly HeldJob[]): Promise<void> {
    const { log } = this.options;
    const waiting = jobs.filter((job) => job.needs(generator.name));
    if (waiting.length === 0) {
      return;
    }
    log.info(`${generator.name}: ${waiting.length} to make.`);
    await Array.fromAsync(waiting, async (job) => {
      if (job.needs(generator.name)) {
        await this.makeDraft(generator, job);
      }
    });
    await generator.unload().catch((error: unknown) => {
      log.warn(`${generator.name}: couldn't free the graphics card: ${message(error)}`);
    });
  }

  private async makeDraft(generator: Generator, held: HeldJob): Promise<void> {
    const seed = pickSeed(held.job.triedSeeds);
    const startedAt = performance.now();
    try {
      const draft = await this.make(generator, held, seed);
      await held.handIn(draft);
      const seconds = Math.round((performance.now() - startedAt) / 1000);
      this.options.log.info(`${held.job.product.id} with ${generator.name}: ${describe(draft)} (${seconds} s)`);
    } catch (error) {
      if (error instanceof GeneratorDownError && !held.isOver) {
        throw error;
      }
      held.noteCrash({ generator: generator.name, seed, reason: message(error) });
    }
  }

  private async make({ name, pose, generate }: Generator, held: HeldJob, seed: number): Promise<DraftToSend> {
    const { sizes, pictureUrl, product } = held.job;
    const size = sizes[0]?.sceneSize;
    if (!size) {
      throw new Error("The product has no size to fit a model to.");
    }
    const { signal } = held;
    const picture = await this.options.loadPicture(pictureUrl, signal);
    const generated = await generate({ picture, size, seed, signal });
    signal.throwIfAborted();
    const { files, problems } = await inspect({
      ...generated,
      pose,
      picture,
      size,
      isTable: isTable(product.category),
    });
    return {
      generator: name,
      version: generated.version,
      seed: generated.seed,
      settings: generated.settings,
      files,
      problems: files ? [...problems, ...warnAboutOtherOptions(size, sizes)] : problems,
    };
  }
}

function pickSeed(tried: readonly number[]): number {
  const seed = randomInt(MAX_SEED);
  return tried.includes(seed) ? pickSeed(tried) : seed;
}

async function inspect(raw: Raw): Promise<Made> {
  try {
    return await cleanUp(raw);
  } catch (error) {
    if (error instanceof BrokenModelError) {
      return { files: null, problems: [error.message] };
    }
    throw error;
  }
}

function describe({ files, problems }: DraftToSend): string {
  const outcome = files ? "handed in" : "broken";
  return problems.length === 0 ? outcome : `${outcome}, but: ${problems.join(" ")}`;
}
