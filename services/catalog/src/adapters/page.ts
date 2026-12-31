import type { DefaultUnit } from "../dimensions/measure.ts";
import type { Shape } from "../dimensions/shape.ts";
import { extractJsonLd, isNode } from "../json-ld.ts";
import type { JsonNode } from "../json-ld.ts";
import { tidy } from "../products/text.ts";
import { sizeSectionText } from "../size-section.ts";
import type { Dimensions } from "../size.ts";
import { shapeNamed } from "../taxonomy/classify.ts";
import type { Classifiable } from "../taxonomy/classify.ts";
import type { RawVariant } from "../types.ts";
import { dimensionsOf } from "./page-dimensions.ts";
import type { Reading } from "./page-dimensions.ts";
import { hasType, imagesIn, nodesOf, textIn } from "./page-nodes.ts";
import { offersOf } from "./page-offers.ts";

type ShapeFinder = (named: Classifiable) => Shape;

type PageData = {
  title: string | null;
  brand: string | null;
  description: string | null;
  images: string[];
  variants: RawVariant[];
  breadcrumbs: string[];
  dimensions: Dimensions | null;
  sizeText: string;
  isProduct: boolean;
};

export function readProductPage(html: string, unit: DefaultUnit = "in", shapeOf: ShapeFinder = shapeNamed): PageData {
  const nodes = extractJsonLd(html);
  const product = nodes.find((node) => hasType(node, "product", "productgroup"));
  const { name, brand, description, image, category } = product ?? {};
  const options = nodesOf(product?.hasVariant);
  const title = textIn(name);
  const breadcrumbs = trailOf(nodes, category);
  const reading = { unit, shape: shapeOf({ title: tidy(title), breadcrumbs }) };
  return {
    title,
    brand: textIn(brand),
    description: textIn(description),
    images: [image, ...options.map((option) => option.image)].flatMap((picture) => imagesIn(picture)),
    variants: product ? variantsOf(product, options, reading) : [],
    breadcrumbs,
    dimensions: product ? dimensionsOf(product, reading) : null,
    sizeText: sizeSectionText(html),
    isProduct: product !== undefined,
  };
}

function variantsOf(product: JsonNode, options: readonly JsonNode[], reading: Reading): RawVariant[] {
  if (options.length === 0) {
    return offersOf(product, { name: textIn(product.name), dimensions: null });
  }
  return options.flatMap((option) =>
    offersOf(option, { name: textIn(option.name), dimensions: dimensionsOf(option, reading) }),
  );
}

function trailOf(nodes: readonly JsonNode[], category: unknown): string[] {
  const list = nodes.find((node) => hasType(node, "breadcrumblist"));
  const names = nodesOf(list?.itemListElement)
    .toSorted((one, other) => Number(one.position ?? 0) - Number(other.position ?? 0))
    .map(({ name, item }) => textIn(name) ?? (isNode(item) ? textIn(item.name) : null))
    .filter((name) => name !== null);
  const own = textIn(category)?.split(/\s*[>/]\s*/u) ?? [];
  return [...names.slice(0, -1), ...own];
}
