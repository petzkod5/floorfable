import type { ReactNode } from "react";

import type { ArrangedPiece } from "../../lib/arrangement.ts";
import { itemAt } from "../../lib/item-at.ts";
import { newProductPiece } from "../../lib/plan/furniture/new-piece.ts";
import { formatSides } from "../../lib/plan/units.ts";
import type { Units } from "../../lib/plan/units.ts";
import { describePrices, matchingOptions } from "../../lib/store-furniture.ts";
import type { StoreProduct } from "../../lib/store-furniture.ts";
import { ActionButton } from "./ActionButton.tsx";
import { StorePicture } from "./StorePicture.tsx";
import type { StoreSearch } from "./use-store-search.ts";

type StoreResultsProps = {
  found: StoreSearch;
  units: Units;
  isHidden: boolean;
  onPoint: (piece: ArrangedPiece) => void;
  onOpen: (product: StoreProduct) => void;
};
type StoreTileProps = Pick<StoreResultsProps, "units" | "onPoint"> & { product: StoreProduct; onOpen: () => void };

const PICTURE = 96;

export function StoreResults({ found, units, isHidden, onPoint, onOpen }: StoreResultsProps): ReactNode {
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
              <StoreTile product={product} units={units} onPoint={onPoint} onOpen={() => onOpen(product)} />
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

function StoreTile({ product, units, onPoint, onOpen }: StoreTileProps): ReactNode {
  const options = matchingOptions(product);
  const first = itemAt(options, 0);
  const point = (): void => onPoint(newProductPiece(product, first));
  return (
    <button type="button" className="store-tile" onPointerEnter={point} onFocus={point} onClick={onOpen}>
      <StorePicture address={product.pictures[0]?.small} side={PICTURE} />
      <strong>{product.title}</strong>
      <span>{describePrices(options)}</span>
      <span>{formatSides(first.size, units)}</span>
      <span>{product.store}</span>
    </button>
  );
}
