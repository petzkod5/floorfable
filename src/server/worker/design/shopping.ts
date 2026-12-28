import type { ListedProduct } from "../../../../services/catalog/src/contract.ts";
import { USUAL_CURRENCY } from "../../../lib/design/design.ts";
import type { Missing } from "../../../lib/design/design.ts";
import { CatalogError } from "../../catalog/catalog-error.ts";
import { searchFurniture } from "../../catalog/client.ts";
import { reportProblem } from "../report-problem.ts";
import type { Brief } from "./brief.ts";
import { DesignStoppedError } from "./design-stopped-error.ts";
import type { DesignHome, DesignRoom } from "./open-home.ts";

export type Offer = { id: string; product: ListedProduct; option: ListedProduct["variants"][number]; price: number };
export type Need = {
  room: DesignRoom;
  category: string;
  label: string;
  count: number;
  offers: Offer[];
  why: Missing["why"] | null;
};
type Item = Brief["rooms"][number]["items"][number];
type Wish = Omit<Need, "offers" | "why"> & { words: string; share: number; maxWidth: number; maxDepth: number };
type Found = { products: ListedProduct[]; isTooExpensive: boolean };
type Search = NonNullable<Parameters<typeof searchFurniture>[0]>;

const MOST_WISHES = 30;
const MOST_ALIKE = 12;
const MOST_PRODUCTS = 5;
const OPTIONS_EACH = 2;
const SEARCHES_AT_ONCE = 5;
const MOST_WORDS = 100;
const LEEWAY = 1.5;
const SMALLEST_CM = 20;
const HUNDRED = 100;
const NOTHING: Found = { products: [], isTooExpensive: false };

export async function goShopping(home: DesignHome, brief: Brief, labels: Map<string, string>): Promise<Need[]> {
  const wishes = wishesIn(home, brief, labels);
  const found = new Map<Wish, Found>();
  const waiting = [...wishes];
  async function searchOn(): Promise<void> {
    const wish = waiting.shift();
    if (wish) {
      found.set(wish, await searchFor(wish, home));
      await searchOn();
    }
  }
  try {
    await Promise.all(Array.from({ length: SEARCHES_AT_ONCE }, async () => searchOn()));
  } catch (error) {
    throw catalogProblem(error);
  }
  const known = new Map<string, Offer>();
  return wishes.map((wish) => toNeed(wish, found.get(wish) ?? NOTHING, { known, currency: currencyOf(home) }));
}

export function catalogProblem(error: unknown): unknown {
  if (!(error instanceof CatalogError)) {
    return error;
  }
  reportProblem("The furniture catalog can't be used for a design", error);
  return new DesignStoppedError("catalog-down", { cause: error });
}

export function currencyOf({ order }: DesignHome): string {
  return order.taste.budget?.currency ?? USUAL_CURRENCY;
}

function wishesIn({ rooms }: DesignHome, brief: Brief, labels: Map<string, string>): Wish[] {
  return brief.rooms
    .flatMap(({ room: id, items }) => {
      const room = rooms.find((one) => one.id === id);
      return room ? items.flatMap((item) => toWish(room, item, labels.get(item.category))) : [];
    })
    .slice(0, MOST_WISHES);
}

function toWish(room: DesignRoom, item: Item, label: string | undefined): Wish[] {
  if (label === undefined || item.count < 1) {
    return [];
  }
  const { left, right, top, bottom } = room.facts.bounds;
  const longest = Math.max(right - left, bottom - top) * HUNDRED;
  const sideOf = (wanted: number): number => Math.floor(Math.max(SMALLEST_CM, Math.min(wanted, longest)));
  const words = item.search_words.replaceAll(/[^\p{L}\p{N} ]+/gu, " ").trim();
  return [
    {
      room,
      label,
      category: item.category,
      count: Math.min(item.count, MOST_ALIKE),
      words: words.slice(0, MOST_WORDS),
      share: Math.min(Math.max(item.budget_share, 0), 1),
      maxWidth: sideOf(item.max_width_cm),
      maxDepth: sideOf(item.max_depth_cm),
    },
  ];
}

async function searchFor(wish: Wish, home: DesignHome): Promise<Found> {
  const { category, words, maxWidth, maxDepth, share, count } = wish;
  const most = home.order.taste.budget?.amount;
  const maxPrice = most === undefined ? undefined : inCents(Math.min(most, (most * share * LEEWAY) / count));
  const sized: Search = {
    category: [category],
    mounting: ["floor"],
    inStock: true,
    currency: currencyOf(home),
    maxWidth,
    maxDepth,
    limit: MOST_PRODUCTS,
  };
  const products = await firstFinds([
    ...(words === "" ? [] : [{ ...sized, q: words, maxPrice }]),
    { ...sized, maxPrice },
    ...(most === undefined ? [] : [{ ...sized, maxPrice: most, sort: "price_asc" as const }]),
  ]);
  if (products.length > 0 || most === undefined) {
    return { products, isTooExpensive: false };
  }
  const { total } = await searchFurniture({ ...sized, limit: 1 });
  return { products, isTooExpensive: total > 0 };
}

async function firstFinds([search, ...others]: Search[]): Promise<ListedProduct[]> {
  if (!search) {
    return [];
  }
  const { items } = await searchFurniture(search);
  return items.length > 0 ? items : firstFinds(others);
}

function toNeed(
  { room, category, label, count }: Wish,
  { products, isTooExpensive }: Found,
  { known, currency }: { known: Map<string, Offer>; currency: string },
): Need {
  const options = products.flatMap((product) => optionsOf(product, currency));
  const offers = options.map((one) => {
    const key = `${one.product.id} ${one.option.id}`;
    const offer = known.get(key) ?? { ...one, id: `P${known.size + 1}` };
    known.set(key, offer);
    return offer;
  });
  const whyNone = isTooExpensive ? "too-expensive" : "not-found";
  return { room, category, label, count, offers, why: offers.length > 0 ? null : whyNone };
}

function optionsOf(product: ListedProduct, currency: string): Omit<Offer, "id">[] {
  return product.variants
    .flatMap((option) => (option.price === null ? [] : [{ product, option, price: option.price }]))
    .filter(
      ({ option }) =>
        product.matchingVariantIds.includes(option.id) &&
        option.inStock &&
        !option.discontinued &&
        option.currency.toUpperCase() === currency,
    )
    .toSorted((one, other) => one.price - other.price)
    .slice(0, OPTIONS_EACH);
}

function inCents(price: number): number {
  return Math.max(1, Math.round(price * HUNDRED)) / HUNDRED;
}
