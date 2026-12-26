import { initial } from "./initial.ts";
import type { Migration } from "./migration.ts";
import { mounting } from "./mounting.ts";

export const MIGRATIONS: readonly Migration[] = [initial, mounting];
