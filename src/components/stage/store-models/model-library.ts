import { MOST_MODELS_ASKED, readyModelsSchema } from "../../../lib/store-models.ts";
import type { ReadyModel } from "../../../lib/store-models.ts";
import { request } from "../../request.ts";
import { wait } from "../../wait.ts";
import { whenSeenAgain } from "../../when-seen-again.ts";
import { ModelDownloads } from "./model-downloads.ts";
import type { Prepare } from "./model-downloads.ts";
import { releaseFromCard } from "./store-model.ts";
import type { StoreModel, StoreModels } from "./store-model.ts";

const ADDRESS = "/api/furniture/models";
const SECOND = 1000;
const PAUSES = [5, 15, 30, 60, 120, 240].map((seconds) => seconds * SECOND);
const LONGEST_PAUSE = 300 * SECOND;
const MOST_ROUNDS = 40;
const ASKED_JUST_NOW = 30 * SECOND;
const ARRIVE_TOGETHER = 200;

export class ModelLibrary {
  private wanted: ReadonlySet<string> = new Set();
  private loaded: StoreModels = new Map();
  private readonly arrived = new Map<string, StoreModel>();
  private readonly listeners = new Set<() => void>();
  private readonly downloads = new ModelDownloads((product, model) => this.receive(product, model));
  private asking: AbortController | null = null;
  private askedAt = 0;

  readonly get = (): StoreModels => this.loaded;

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  prepareWith(prepare: Prepare): () => void {
    return this.downloads.prepareWith(prepare);
  }

  follow(products: string[]): void {
    const before = this.wanted;
    this.wanted = new Set(products);
    this.downloads.keepOnly(this.wanted);
    this.show([...this.loaded].filter(([product]) => this.wanted.has(product)));
    if (products.some((product) => !before.has(product))) {
      this.startAsking();
    }
  }

  close(): void {
    this.asking?.abort();
    this.follow([]);
  }

  private startAsking(): void {
    this.asking?.abort();
    this.asking = new AbortController();
    const { signal } = this.asking;
    void this.askUntilAborted(signal);
    whenSeenAgain(() => this.askIfLongAgo(), signal);
  }

  private askIfLongAgo(): void {
    if (this.missing().length > 0 && Date.now() - this.askedAt > ASKED_JUST_NOW) {
      this.startAsking();
    }
  }

  private async askUntilAborted(signal: AbortSignal): Promise<void> {
    try {
      await this.askFromRound(0, signal);
    } catch (error) {
      if (!signal.aborted) {
        throw error;
      }
    }
  }

  private async askFromRound(round: number, signal: AbortSignal): Promise<void> {
    if (round >= MOST_ROUNDS || this.missing().length === 0) {
      return;
    }
    if (!document.hidden) {
      await this.ask(signal);
    }
    await wait(PAUSES[round] ?? LONGEST_PAUSE, signal);
    await this.askFromRound(round + 1, signal);
  }

  private async ask(signal: AbortSignal): Promise<void> {
    this.askedAt = Date.now();
    try {
      await this.askInParts(this.missing(), signal);
    } catch (error) {
      signal.throwIfAborted();
      console.warn("Couldn't ask for the 3D models of store products, so they keep their usual shapes.", error);
    }
  }

  private async askInParts(products: string[], signal: AbortSignal): Promise<void> {
    this.downloads.lineUp(await askFor(products.slice(0, MOST_MODELS_ASKED), signal));
    if (products.length > MOST_MODELS_ASKED) {
      await this.askInParts(products.slice(MOST_MODELS_ASKED), signal);
    }
  }

  private missing(): string[] {
    return [...this.wanted].filter((product) => !this.loaded.has(product) && !this.arrived.has(product));
  }

  private receive(product: string, model: StoreModel): void {
    if (this.arrived.size === 0) {
      setTimeout(() => this.showArrived(), ARRIVE_TOGETHER);
    }
    this.arrived.set(product, model);
  }

  private showArrived(): void {
    const models = Map.groupBy(this.arrived, ([product]) => this.wanted.has(product));
    this.arrived.clear();
    for (const [, model] of models.get(false) ?? []) {
      releaseFromCard(model);
    }
    this.show([...this.loaded, ...(models.get(true) ?? [])]);
  }

  private show(models: [string, StoreModel][]): void {
    if (models.length === this.loaded.size) {
      return;
    }
    this.loaded = new Map(models);
    for (const listener of this.listeners) {
      listener();
    }
  }
}

async function askFor(products: string[], signal: AbortSignal): Promise<ReadyModel[]> {
  const headers = { "content-type": "application/json" };
  const answer = await request(ADDRESS, { method: "POST", headers, body: JSON.stringify({ products }), signal });
  return readyModelsSchema.parse(answer).models;
}
