import { readProductPage } from "../adapters/page.ts";
import { hasText } from "../has-text.ts";
import type { Detail, ProductForSizing } from "../ingest/types.ts";
import { itemAt } from "../item-at.ts";
import { optionSections, textForOption } from "../option-sections.ts";
import { withNominalHeight } from "../products/nominal-height.ts";
import { cleanPictures } from "../products/pictures.ts";
import { sizeOptions } from "../products/size-options.ts";
import { toDescription, toPlainText } from "../products/text.ts";
import type { Source } from "../sources.ts";
import { shapeOf } from "../taxonomy/describe.ts";
import type { RawVariant } from "../types.ts";

const WITH_MATTRESS = /\b(?:w\/|with)\s*mattress\b/iu;

export function sizesFromPage(
  product: ProductForSizing,
  html: string,
  { defaultUnit }: Pick<Source, "defaultUnit">,
  rugHeightCm: number | null,
): Detail {
  const shape = shapeOf(product.category, product.title);
  const page = readProductPage(html, defaultUnit, () => shape);
  const optionNamed = indexById(page.variants);
  const sections = WITH_MATTRESS.test(product.title) ? [] : optionSections(html);
  const sized = sizeOptions(
    product.variants.map(({ title, externalId, sku }) => ({
      title,
      stated: (optionNamed.get(externalId) ?? optionNamed.get(sku ?? ""))?.dimensions,
      ownText: textForOption(sections, title),
    })),
    {
      text: [product.title, product.description ?? "", page.sizeText].join("\n"),
      productSize: page.dimensions,
      unit: defaultUnit,
      shape,
    },
  );
  return {
    sizes: product.variants.map(({ id }, index) => ({
      id,
      ...withNominalHeight(itemAt(sized, index), product.category, rugHeightCm),
    })),
    description: page.description === null ? null : toDescription(toPlainText(page.description)),
    images: cleanPictures(page.images),
  };
}

function indexById(variants: readonly RawVariant[]): Map<string, RawVariant> {
  const byId = new Map<string, RawVariant>();
  for (const variant of variants) {
    for (const id of [variant.externalId, variant.sku]) {
      if (hasText(id)) {
        byId.set(id, variant);
      }
    }
  }
  return byId;
}
