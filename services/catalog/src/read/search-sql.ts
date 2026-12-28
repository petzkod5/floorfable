import { MODEL_OF_PRODUCT } from "../models/standing.ts";
import type { ProductQuery, SortOrder } from "./types.ts";

type SearchSql = { count: string; countValues: unknown[]; page: string; pageValues: unknown[] };

type Condition = readonly [value: unknown, toSql: (parameter: string) => string];

const ORDER: Readonly<Record<SortOrder, string>> = {
  relevance: "sort_value DESC, p.first_seen_at DESC, p.id",
  newest: "sort_value DESC, p.id",
  price_asc: "sort_value ASC NULLS LAST, p.id",
  price_desc: "sort_value DESC NULLS LAST, p.id",
  name: "sort_value, p.id",
};

export function searchSql(query: ProductQuery): SearchSql {
  const values: unknown[] = [];
  const addValue = (value: unknown): string => `$${values.push(value)}`;
  const toSql = (conditions: readonly Condition[]): string[] =>
    conditions.filter(([value]) => value !== undefined).map(([value, render]) => render(addValue(value)));

  const asked = toSql(variantConditions(query));
  const option = ["v.product_id = p.id", "v.active", "v.placeable", ...asked].join(" AND ");
  const words = query.search === undefined ? null : `websearch_to_tsquery('english', ${addValue(query.search)})`;
  const product = ["p.state = 'published'", ...toSql(productConditions(query)), ...matching(words)].join(" AND ");
  const checkEachProduct = isNarrow(query) ? " OFFSET 0" : "";
  const withOption = ` AND EXISTS (SELECT 1 FROM product_variants v WHERE ${option}${checkEachProduct})`;
  const candidates = `products p WHERE ${product}${asked.length === 0 ? "" : withOption}`;
  const countValues = [...values];

  const order = ORDER[query.sort];
  const sortValue = sortValues(option, words)[query.sort];
  const paging = `LIMIT ${addValue(query.limit)} OFFSET ${addValue(query.offset)}`;
  return {
    count: `SELECT count(*)::int AS total FROM ${candidates}`,
    countValues,
    page: `SELECT p.id, p.source_id, p.state, p.mounting, p.published, p.first_seen_at, p.updated_at, ${MODEL_OF_PRODUCT} AS model,
        (SELECT array_agg(v.id ORDER BY v.position) FROM product_variants v WHERE ${option}) AS ids
      FROM (SELECT p.id, ${sortValue} AS sort_value FROM ${candidates} ORDER BY ${order} ${paging}) page
      JOIN products p ON p.id = page.id ORDER BY ${order}`,
    pageValues: values,
  };
}

function isNarrow({ categories, sources, search }: ProductQuery): boolean {
  return categories !== undefined || sources !== undefined || search !== undefined;
}

function matching(words: string | null): string[] {
  return words === null ? [] : [`p.search @@ ${words}`];
}

function sortValues(option: string, words: string | null): Record<SortOrder, string> {
  return {
    relevance: words === null ? "0" : `ts_rank(p.search, ${words})`,
    newest: "p.first_seen_at",
    price_asc: `(SELECT min(v.price_cents) FROM product_variants v WHERE ${option})`,
    price_desc: `(SELECT max(v.price_cents) FROM product_variants v WHERE ${option})`,
    name: "lower(p.title)",
  };
}

function productConditions({ categories, sources, mountings }: ProductQuery): Condition[] {
  return [
    [categories, (parameter) => `p.category = ANY(${parameter})`],
    [sources, (parameter) => `p.source_id = ANY(${parameter})`],
    [mountings, (parameter) => `p.mounting = ANY(${parameter})`],
  ];
}

function variantConditions(query: ProductQuery): Condition[] {
  return [
    [query.currency, (parameter) => `v.currency = ${parameter}`],
    [query.minPriceCents, (parameter) => `v.price_cents >= ${parameter}`],
    [query.maxPriceCents, (parameter) => `v.price_cents <= ${parameter}`],
    [query.maxWidthCm, (parameter) => `v.width_cm <= ${parameter}`],
    [query.maxDepthCm, (parameter) => `v.depth_cm <= ${parameter}`],
    [query.maxHeightCm, (parameter) => `v.height_cm <= ${parameter}`],
    [query.inStock, (parameter) => `v.in_stock = ${parameter}`],
  ];
}
