import { doneSchema } from "../../../services/catalog/src/model-contract.ts";
import { reviewsSchema } from "../../../services/catalog/src/review-contract.ts";
import type { ReviewRequest, Reviews } from "../../../services/catalog/src/review-contract.ts";
import type { DraftFile, FailedModel, ModelChoice, ModelReview, ModelReviewsReply } from "../../lib/model-reviews.ts";
import { fail } from "../requests.ts";
import { askCatalog, readCatalogFile } from "./ask-catalog.ts";
import { nameOfStore } from "./browse.ts";
import { CatalogError } from "./catalog-error.ts";

type EndedJob = Reviews["waiting"]["items"][number];

const REVIEWS_PATH = "/v1/models/reviews";
const CONFLICT = 409;
const NOT_FOUND = 404;

export async function listModelReviews(): Promise<ModelReviewsReply> {
  const { waiting, failed } = await askCatalog(REVIEWS_PATH, reviewsSchema);
  return {
    waiting: { total: waiting.total, items: waiting.items.map((job) => toReview(job)) },
    failed: {
      total: failed.total,
      items: failed.items.map((job) => ({
        ...describeProduct(job),
        reason: job.reason,
        attempts: job.attempts,
        failedAt: Date.parse(job.endedAt),
      })),
    },
  };
}

export async function saveModelChoice(reviewer: string, { job, ...choice }: ModelChoice): Promise<void> {
  const review: ReviewRequest = { ...choice, reviewer };
  await askCatalog(`${REVIEWS_PATH}/${job}`, doneSchema, review);
}

export async function readDraftFile({ draft, file }: DraftFile): Promise<ArrayBuffer> {
  return readCatalogFile(`/v1/models/drafts/${draft}/${file}`);
}

export function explainModelFailure(error: unknown): Response {
  if (error instanceof CatalogError && error.status === CONFLICT) {
    return fail(CONFLICT, error.message);
  }
  if (error instanceof CatalogError && error.status === NOT_FOUND) {
    return fail(410, "The catalog doesn't have that. 3D models may be switched off there.");
  }
  console.error(error);
  return fail(503, "The furniture catalog can't be reached right now. Try again in a few minutes.");
}

function toReview(job: EndedJob): ModelReview {
  const size = job.sizes[0]?.sceneSize;
  return {
    ...describeProduct(job),
    size: size ? { width: size.x, height: size.y, depth: size.z } : null,
    drafts: job.drafts.map(({ id, generator, version, problems, hasFiles }) => ({
      id,
      generator,
      version,
      problems,
      hasFiles,
    })),
  };
}

function describeProduct({
  job,
  product,
  pictureUrl,
  isPlaced,
}: EndedJob): Omit<FailedModel, "reason" | "attempts" | "failedAt"> {
  const [source = ""] = product.id.split(":");
  const isWebAddress = /^https?:\/\//iu.test(product.url) && URL.canParse(product.url);
  return {
    job,
    title: product.title,
    store: nameOfStore(source),
    address: isWebAddress ? product.url : null,
    picture: pictureUrl,
    isPlaced,
  };
}
