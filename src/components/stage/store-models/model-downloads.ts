import type { ModelFile, ReadyModel } from "../../../lib/store-models.ts";
import { UndrawableError } from "../../model-files/undrawable-error.ts";
import { requestFile } from "../../request.ts";
import { readStoreModel } from "./store-model.ts";
import type { StoreModel } from "./store-model.ts";

export type Prepare = (model: StoreModel) => Promise<void>;
type Receive = (product: string, model: StoreModel) => void;

const ADDRESS = "/api/furniture/models/file";
const MOST_AT_ONCE = 3;

export class ModelDownloads {
  private readonly receive: Receive;
  private readonly underWay = new Set<string>();
  private readonly broken = new Set<string>();
  private waiting: ReadyModel[] = [];
  private prepare: Prepare | null = null;

  constructor(receive: Receive) {
    this.receive = receive;
  }

  prepareWith(prepare: Prepare): () => void {
    this.prepare = prepare;
    return () => {
      this.prepare = this.prepare === prepare ? null : this.prepare;
    };
  }

  keepOnly(products: ReadonlySet<string>): void {
    this.waiting = this.waiting.filter(({ product }) => products.has(product));
  }

  lineUp(models: ReadyModel[]): void {
    const known = new Set([...this.underWay, ...this.waiting.map(({ product }) => product)]);
    this.waiting.push(...models.filter((model) => !known.has(model.product) && !this.broken.has(nameOf(model))));
    this.startMore();
  }

  private startMore(): void {
    while (this.underWay.size < MOST_AT_ONCE) {
      const next = this.waiting.shift();
      if (!next) {
        return;
      }
      this.underWay.add(next.product);
      void this.finish(next);
    }
  }

  private async finish(next: ReadyModel): Promise<void> {
    await this.fetchOne(next);
    this.underWay.delete(next.product);
    this.startMore();
  }

  private async fetchOne(ready: ReadyModel): Promise<void> {
    try {
      const [shape, texture] = await Promise.all([download(ready, "shape"), download(ready, "texture")]);
      const model = await readStoreModel({ shape, texture }, ready);
      await this.prepare?.(model);
      this.receive(ready.product, model);
    } catch (error) {
      if (error instanceof UndrawableError) {
        this.broken.add(nameOf(ready));
      }
      console.warn("Couldn't load the 3D model of a store product, so it keeps its usual shape.", error);
    }
  }
}

function nameOf({ shape, texture }: ReadyModel): string {
  return `${shape} ${texture}`;
}

async function download({ product, ...names }: ReadyModel, file: ModelFile["file"]): Promise<Blob> {
  const query = new URLSearchParams({ product, file, name: names[file] });
  return requestFile(`${ADDRESS}?${query.toString()}`, {});
}
