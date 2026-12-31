import { useId, useRef, useState } from "react";
import type { ReactNode } from "react";

import type { ArrangedPiece } from "../../lib/arrangement.ts";
import { itemAt } from "../../lib/item-at.ts";
import { describeTooTall } from "../../lib/plan/furniture/describe-arranging.ts";
import { newProductPiece } from "../../lib/plan/furniture/new-piece.ts";
import { formatSize } from "../../lib/plan/units.ts";
import type { Units } from "../../lib/plan/units.ts";
import { formatPrice, matchingOptions } from "../../lib/store-furniture.ts";
import type { StoreOption, StoreProduct } from "../../lib/store-furniture.ts";
import { isPointed } from "../keys.ts";
import { useBorrowedFocus } from "../use-borrowed-focus.ts";
import { StoreLink } from "./StoreLink.tsx";
import { StorePicture } from "./StorePicture.tsx";

export type PickProduct = (piece: ArrangedPiece, isPointed: boolean) => void;
type StoreDetailsProps = {
  product: StoreProduct;
  units: Units;
  action: string;
  onBack: () => void;
  onPick: PickProduct;
};

const PICTURE = 240;
const MOST_PICTURES = 8;

export function StoreDetails({ product, units, action, onBack, onPick }: StoreDetailsProps): ReactNode {
  const box = useRef<HTMLDivElement>(null);
  const heading = useId();
  const [chosen, setChosen] = useState(() => itemAt(matchingOptions(product), 0));
  const tooTall = describeTooTall(chosen.size, units);
  useBorrowedFocus(box, true);
  return (
    <div ref={box} className="store-details" role="group" aria-labelledby={heading} tabIndex={-1}>
      <button type="button" className="quiet" onClick={onBack}>
        Back to the results
      </button>
      <ul className="store-pictures">
        {product.pictures.slice(0, MOST_PICTURES).map(({ small, full }, index) => (
          <li key={full}>
            <StorePicture
              address={small}
              sharper={full}
              label={`${product.title}, picture ${index + 1}`}
              side={PICTURE}
            />
          </li>
        ))}
      </ul>
      <h3 id={heading}>{product.title}</h3>
      <OptionChoice product={product} chosen={chosen} onChoose={setChosen} />
      <p>
        <strong>{formatPrice(chosen)}</strong> · {describeStock(product, chosen)}
      </p>
      <p>{formatSize(chosen.size, units)}</p>
      {tooTall !== null && <p>{tooTall}</p>}
      <button
        type="button"
        className="primary"
        onClick={({ nativeEvent }) => onPick(newProductPiece(product, chosen), isPointed(nativeEvent))}
      >
        {action}
      </button>
      <StoreLink product={product} />
      {product.description !== "" && <p className="store-words">{product.description}</p>}
    </div>
  );
}

type OptionChoiceProps = { product: StoreProduct; chosen: StoreOption; onChoose: (option: StoreOption) => void };

function OptionChoice({ product: { options }, chosen, onChoose }: OptionChoiceProps): ReactNode {
  return options.length === 1 ? (
    chosen.title !== null && <p>{chosen.title}</p>
  ) : (
    <label className="store-option">
      Option
      <select
        value={chosen.id}
        onChange={({ target }) => onChoose(options.find(({ id }) => id === target.value) ?? chosen)}
      >
        {options.map((option, index) => (
          <option key={option.id} value={option.id}>
            {`${option.title ?? `Option ${index + 1}`}, ${formatPrice(option)}${option.isInStock ? "" : ", out of stock"}`}
          </option>
        ))}
      </select>
    </label>
  );
}

function describeStock({ isSold }: StoreProduct, option: StoreOption): string {
  if (!isSold || !option.isSold) {
    return "No longer sold";
  }
  return option.isInStock ? "In stock" : "Out of stock";
}
