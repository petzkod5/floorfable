import type { Mounting, Sources } from "../contract.ts";
import type { ModelStanding } from "../models/standing.ts";
import type { PublishedProduct } from "../types.ts";

export type SortOrder = "relevance" | "newest" | "price_asc" | "price_desc" | "name";

export type ProductQuery = {
  categories?: readonly string[] | undefined;
  sources?: readonly string[] | undefined;
  mountings?: readonly string[] | undefined;
  search?: string | undefined;
  currency?: string | undefined;
  minPriceCents?: number | undefined;
  maxPriceCents?: number | undefined;
  maxWidthCm?: number | undefined;
  maxDepthCm?: number | undefined;
  maxHeightCm?: number | undefined;
  inStock?: boolean | undefined;
  sort: SortOrder;
  limit: number;
  offset: number;
};

export type StoredProduct = {
  id: string;
  source: string;
  listed: boolean;
  mounting: Mounting;
  published: PublishedProduct;
  model: ModelStanding;
  firstSeenAt: Date;
  updatedAt: Date;
};

export type FoundProduct = { matchingVariantIds: string[] } & StoredProduct;

export type FoundProducts = { items: FoundProduct[]; total: number };

export type LastRun = NonNullable<Sources["sources"][number]["lastRun"]>;

export type SourceStatus = {
  id: string;
  name: string;
  type: string;
  base_url: string;
  enabled: boolean;
  running: boolean;
  next_run_at: Date;
  last_success_at: Date | null;
  last_run: LastRun | null;
  states: Partial<Record<string, number>>;
  reasons: Record<string, number>;
};
