import { glassOfModels } from "./glass-of-models.ts";
import { initial } from "./initial.ts";
import type { Migration } from "./migration.ts";
import { modelJobs } from "./model-jobs.ts";
import { modelReviews } from "./model-reviews.ts";
import { mounting } from "./mounting.ts";
import { pictureBackdrops } from "./picture-backdrops.ts";
import { publishedModels } from "./published-models.ts";
import { retryRobotsRefusals } from "./retry-robots-refusals.ts";
import { rugsWithoutModels } from "./rugs-without-models.ts";

export const MIGRATIONS: readonly Migration[] = [
  initial,
  mounting,
  retryRobotsRefusals,
  modelJobs,
  modelReviews,
  publishedModels,
  rugsWithoutModels,
  pictureBackdrops,
  glassOfModels,
];
