import type { Logger } from "../log.ts";
import { message } from "../message.ts";
import { JobLostError } from "../models/job-lost-error.ts";
import type { CatalogClient, DraftToSend, Job } from "./catalog-client.ts";

type Deps = { catalog: CatalogClient; log: Logger; signal: AbortSignal };
type Crash = { generator: string; seed: number; reason: string };

export class HeldJob {
  readonly job: Job;
  readonly signal: AbortSignal;
  private readonly deps: Deps;
  private readonly lost = new AbortController();
  private readonly handedIn: Set<string>;
  private readonly crashes: Crash[] = [];
  private mayHaveFiles: boolean;

  constructor(job: Job, deps: Deps) {
    this.job = job;
    this.deps = deps;
    this.handedIn = new Set(job.handedIn);
    this.mayHaveFiles = job.handedIn.length > 0;
    this.signal = AbortSignal.any([deps.signal, this.lost.signal]);
  }

  get isOver(): boolean {
    return this.signal.aborted;
  }

  needs(generator: string): boolean {
    return !this.isOver && !this.handedIn.has(generator);
  }

  async renew(): Promise<void> {
    await this.whileMine("renew it", async (catalog) => catalog.renew(this.job));
  }

  async handIn(draft: DraftToSend): Promise<void> {
    try {
      await this.deps.catalog.handIn(this.job, draft);
    } catch (error) {
      this.noteIfLost(error);
      throw error;
    }
    this.handedIn.add(draft.generator);
    this.mayHaveFiles ||= draft.files !== null;
  }

  noteCrash(crash: Crash): void {
    if (this.isOver) {
      return;
    }
    this.deps.log.warn(`${this.job.product.id} with ${crash.generator}: ${crash.reason}`);
    this.crashes.push(crash);
  }

  async settle(generators: readonly string[]): Promise<void> {
    const crashed = new Set(this.crashes.map(({ generator }) => generator));
    if (generators.some((name) => !this.handedIn.has(name) && !crashed.has(name))) {
      await this.whileMine("give it back", async (catalog) => catalog.release(this.job));
    } else if (this.mayHaveFiles) {
      await this.whileMine("finish it", async (catalog) => this.finish(catalog));
    } else {
      await this.giveUp();
    }
  }

  private async finish(catalog: CatalogClient): Promise<void> {
    await Promise.all(this.crashes.map(async (crash) => catalog.handIn(this.job, describeCrash(crash))));
    try {
      await catalog.finish(this.job);
    } catch (error) {
      if (!(error instanceof JobLostError)) {
        throw error;
      }
      await this.giveUp();
    }
  }

  private async giveUp(): Promise<void> {
    const reasons = this.crashes.map(({ generator, reason }) => `${generator}: ${reason}`);
    const reason = reasons.length > 0 ? reasons.join(" ") : "No generator made anything worth looking at.";
    await this.whileMine("report the failure", async (catalog) => catalog.fail(this.job, reason));
  }

  private async whileMine(aim: string, work: (catalog: CatalogClient) => Promise<void>): Promise<void> {
    if (this.lost.signal.aborted) {
      return;
    }
    try {
      await work(this.deps.catalog);
    } catch (error) {
      this.noteIfLost(error);
      this.deps.log.warn(`${this.job.product.id}: couldn't ${aim}: ${message(error)}`);
    }
  }

  private noteIfLost(error: unknown): void {
    if (error instanceof JobLostError) {
      this.lost.abort(error);
    }
  }
}

function describeCrash({ generator, seed, reason }: Crash): DraftToSend {
  return { generator, version: "unknown", seed, settings: {}, problems: [`It crashed: ${reason}`], files: null };
}
