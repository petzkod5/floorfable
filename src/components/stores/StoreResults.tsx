import { useRef } from "react";
import type { ReactNode } from "react";

import { itemAt } from "../../lib/item-at.ts";
import { formatSides } from "../../lib/plan/units.ts";
import type { Units } from "../../lib/plan/units.ts";
import { describePrices, matchingOptions } from "../../lib/store-furniture.ts";
import type { StoreProduct } from "../../lib/store-furniture.ts";
import { useFocusHeir } from "../use-focus-heir.ts";
import { StorePicture } from "./StorePicture.tsx";
import type { StoreSearch } from "./use-store-search.ts";

type StoreResultsProps = {
  found: StoreSearch;
  units: Units;
  isHidden: boolean;
  onOpen: (product: StoreProduct) => void;
};
type StoreTileProps = { product: StoreProduct; units: Units; onOpen: () => void };

const PICTURE = 96;

export function StoreResults({ found, units, isHidden, onOpen }: StoreResultsProps): ReactNode {
  const { page, isLoading, problem, showMore, retry } = found;
  return (
    <div className="store-results" hidden={isHidden} aria-busy={isLoading}>
      <p className="store-status" role="status">
        {describeSearch(found)}
      </p>
      {problem !== null && <ActionButton label="Try again" heir=".stores input[type=search]" onUse={retry} />}
      {page && problem === null && (
        <ul className="store-tiles">
          {page.products.map((product) => (
            <li key={product.id}>
              <StoreTile product={product} units={units} onOpen={() => onOpen(product)} />
            </li>
          ))}
        </ul>
      )}
      {page && page.next !== null && problem === null && (
        <ActionButton label="Show more" heir=".store-tiles li:last-child button" onUse={showMore} />
      )}
    </div>
  );
}

function describeSearch({ page, isLoading, problem }: StoreSearch): string {
  if (isLoading) {
    return "Looking in the stores…";
  }
  if (problem !== null || !page) {
    return problem ?? "";
  }
  if (page.products.length === 0 && page.next === null) {
    return "Nothing matches. Try another word or fewer filters.";
  }
  const total = page.total.toLocaleString("en-US");
  return `${total} ${page.total === 1 ? "piece" : "pieces"} found`;
}

function StoreTile({ product, units, onOpen }: StoreTileProps): ReactNode {
  const options = matchingOptions(product);
  return (
    <button type="button" className="store-tile" onClick={onOpen}>
      <StorePicture address={product.pictures[0]?.small} side={PICTURE} />
      <strong>{product.title}</strong>
      <span>{describePrices(options)}</span>
      <span>{formatSides(itemAt(options, 0).size, units)}</span>
      <span>{product.store}</span>
    </button>
  );
}

function ActionButton({ label, heir, onUse }: { label: string; heir: string; onUse: () => void }): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  useFocusHeir(button, heir);
  return (
    <button ref={button} type="button" className="store-action" onClick={onUse}>
      {label}
    </button>
  );
}
