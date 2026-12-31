import type { Claimed } from "../model-contract.ts";
import type { ClaimedJob } from "../models/jobs.ts";
import { toSceneSize } from "../scene-size.ts";

type Work = Pick<ClaimedJob, "productId" | "mounting" | "pictureKey" | "published">;

export function presentWork(
  { productId, mounting, pictureKey, published }: Work,
  imageBaseUrl: string,
): Pick<Claimed["jobs"][number], "product" | "pictureUrl" | "sizes"> {
  return {
    product: { id: productId, title: published.title, category: published.category, mounting },
    pictureUrl: `${imageBaseUrl}/${pictureKey}`,
    sizes: published.variants
      .filter(({ active }) => active)
      .map((variant) => ({ variantId: variant.id, sceneSize: toSceneSize(variant) })),
  };
}

export function presentJob(job: ClaimedJob, imageBaseUrl: string): Claimed["jobs"][number] {
  const { id, token, expiresAt, handedIn, triedSeeds } = job;
  return { id, token, expiresAt: expiresAt.toISOString(), ...presentWork(job, imageBaseUrl), handedIn, triedSeeds };
}
