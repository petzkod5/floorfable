import type { ProductVariant } from "../../src/contract.ts";
import { syncSources } from "../../src/ingest/sync-sources.ts";
import { itemAt } from "../../src/item-at.ts";
import { claimedSchema } from "../../src/model-contract.ts";
import { publishNextPick } from "../../src/models/publish-pick.ts";
import { reviewsSchema } from "../../src/review-contract.ts";
import type { Reviews } from "../../src/review-contract.ts";
import type { Answer, Ask } from "./ask.ts";
import { recordingLog } from "./logs.ts";
import { makeRaw, makeSource } from "./make.ts";
import { makeTexture } from "./model-files.ts";
import { drawPhoto, PRODUCT as PRODUCT_SHAPE } from "./picture.ts";
import type { World } from "./world.ts";

type Choice = { choice: "picked"; quarterTurns: number; glass?: string } | { choice: "neither" } | { choice: "again" };

const PRODUCT = "shop:a";
export const SOFA = { x: 2.134, y: 0.813, z: 0.914 };
export const PICKED: Choice = { choice: "picked", quarterTurns: 0 };

export class ModelDesk {
  private readonly world: World;
  private readonly ask: Ask;

  constructor(world: World) {
    const { pool, storage } = world;
    this.world = world;
    this.ask = world.api({ token: "app", models: { pool, storage, token: "worker" } });
  }

  async open(): Promise<void> {
    await this.allowModels();
    await this.world.publish(makeRaw("a"));
  }

  async allowModels(): Promise<void> {
    await syncSources(this.world.pool, [makeSource({ imageRightsConfirmed: true, modelRightsConfirmed: true })]);
  }

  async makeDraft(shape: Buffer): Promise<void> {
    await this.post("queue", "app", { products: [PRODUCT] });
    const { body } = await this.post("jobs/claim", "worker", {});
    const { id, token } = itemAt(claimedSchema.parse(body).jobs, 0);
    const form = new FormData();
    form.set("details", JSON.stringify({ token, generator: "one", version: "1", seed: 1, settings: {}, problems: [] }));
    form.set("shape", new Blob([new Uint8Array(shape)]), "shape.glb");
    form.set("texture", new Blob([new Uint8Array(await makeTexture())]), "texture.webp");
    await this.post(`jobs/${id}/drafts`, "worker", form);
    await this.post(`jobs/${id}/finish`, "worker", { token });
  }

  async reviews(): Promise<Reviews> {
    const { body } = await this.ask("/v1/models/reviews", { headers: { authorization: "Bearer app" } });
    return reviewsSchema.parse(body);
  }

  async choose(choice: Choice): Promise<void> {
    const { waiting, failed } = await this.reviews();
    const { job, drafts } = itemAt([...waiting.items, ...failed.items], 0);
    const draft = choice.choice === "picked" ? { draft: itemAt(drafts, 0).id } : {};
    const { status } = await this.post(`reviews/${job}`, "app", { ...choice, ...draft, reviewer: "ann" });
    if (status !== 200) {
      throw new Error(`The choice wasn't saved: ${status}.`);
    }
  }

  async publish(): Promise<boolean> {
    const { pool, storage } = this.world;
    return publishNextPick({ pool, storage, log: recordingLog() });
  }

  async pickAndPublish(shape: Buffer): Promise<void> {
    await this.makeDraft(shape);
    await this.choose(PICKED);
    await this.publish();
  }

  async letTimePass(): Promise<void> {
    await this.world.pool.query("UPDATE model_reviews SET next_publish_at = now()");
  }

  async model(): Promise<ProductVariant["model"]> {
    const { variants } = await this.world.product(PRODUCT);
    return itemAt(variants, 0).model;
  }

  publicFiles(): string[] {
    return [...this.world.storage.objects.keys()].filter((key) => key.startsWith("models/"));
  }

  async changePicture(name: string, ...before: readonly string[]): Promise<void> {
    const photo = await drawPhoto(PRODUCT_SHAPE, `<text x="300" y="300">${name}</text>`);
    const url = `https://cdn.test/${name}.jpg`;
    this.world.pictures.set(url, photo);
    await this.world.publish(makeRaw("a", { images: [...before, url] }));
  }

  private async post(path: string, token: string, body: unknown): Promise<Answer> {
    return this.ask(`/v1/models/${path}`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      body: body instanceof FormData ? body : JSON.stringify(body),
    });
  }
}
