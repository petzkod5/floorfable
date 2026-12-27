import type { z } from "zod";

import { toItem } from "../../../lib/actions/inputs.ts";
import type { STUDIO_TOOLS } from "../../../lib/assistant/studio-tools.ts";
import { answerWith } from "../../../lib/assistant/tool-answer.ts";
import type { ToolAnswer } from "../../../lib/assistant/tool-answer.ts";
import { newProductPiece } from "../../../lib/plan/furniture/new-piece.ts";
import { matchingOptions } from "../../../lib/store-furniture.ts";
import type { StoreProduct } from "../../../lib/store-furniture.ts";
import { requestStorePage } from "../../stores/stores-api.ts";
import type { Bench } from "./bench.ts";

type Search = z.output<(typeof STUDIO_TOOLS)["search-store-furniture"]["input"]>;

const MOST_PRODUCTS = 10;
const MOST_OPTIONS = 3;
const CENTIMETERS = 100;

export async function searchStores(search: Search, { signal }: Bench): Promise<ToolAnswer> {
  const { products, total } = await requestStorePage(paramsOf(search), 0, signal);
  signal.throwIfAborted();
  const found = products.slice(0, MOST_PRODUCTS).map((product) => describeProduct(product));
  const words = search.words === undefined ? "Searched the stores" : `Searched the stores for ${search.words}`;
  return answerWith("looked", words, { total, products: found });
}

function paramsOf({ words, room, maxPrice, maxWidth, maxDepth }: Search): string {
  const wanted = {
    q: words,
    room,
    maxPrice: maxPrice?.toFixed(2),
    maxWidth: inCentimeters(maxWidth),
    maxDepth: inCentimeters(maxDepth),
  };
  const params = new URLSearchParams();
  for (const [name, value] of Object.entries(wanted)) {
    if (value !== undefined) {
      params.set(name, value);
    }
  }
  return params.toString();
}

function inCentimeters(meters: number | undefined): string | undefined {
  return meters === undefined ? undefined : (meters * CENTIMETERS).toFixed(1);
}

function describeProduct(product: StoreProduct): object {
  return {
    title: product.title,
    store: product.store,
    options: matchingOptions(product)
      .slice(0, MOST_OPTIONS)
      .map((option) => ({
        title: option.title,
        price: option.price,
        currency: option.currency,
        isInStock: option.isInStock,
        item: toItem(newProductPiece(product, option)),
      })),
  };
}
