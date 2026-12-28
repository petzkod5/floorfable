import { initial } from "./initial.ts";
import type { Migration } from "./migration.ts";
import { modelJobs } from "./model-jobs.ts";
import { mounting } from "./mounting.ts";
import { retryRobotsRefusals } from "./retry-robots-refusals.ts";

export const MIGRATIONS: readonly Migration[] = [initial, mounting, retryRobotsRefusals, modelJobs];
