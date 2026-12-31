import type { ReactNode } from "react";

import type { ArrangedPiece } from "../../lib/arrangement.ts";
import { describeTooTall } from "../../lib/plan/furniture/describe-arranging.ts";
import { formatSize } from "../../lib/plan/units.ts";
import type { Units } from "../../lib/plan/units.ts";
import { formatPrice } from "../../lib/store-furniture.ts";
import type { StoreProduct } from "../../lib/store-furniture.ts";
import { StoreLink } from "./StoreLink.tsx";
import { StorePicture } from "./StorePicture.tsx";
import { requestStoreProduct } from "./stores-api.ts";
import { useFromStores } from "./use-from-stores.ts";
import type { FromStores } from "./use-from-stores.ts";

type ProductPiece = Extract<ArrangedPiece, { kind: "product" }>;
type ProductNoteProps = { piece: ProductPiece; units: Units };

const PICTURE = 64;
const CHOOSING_PAUSE = 200;

export function ProductNote({ piece, units }: ProductNoteProps): ReactNode {
  const { productId, optionId, title, size } = piece;
  const reply = useFromStores(productId, async (signal) => requestStoreProduct(productId, signal), CHOOSING_PAUSE);
  const product = reply.status === "ready" ? reply.data : null;
  const tooTall = describeTooTall(size, units);
  const option = product?.options.find(({ id }) => id === optionId);
  return (
    <div className="panel product-note" role="group" aria-label={`About the ${title}`}>
      <StorePicture address={product?.pictures[0]?.small} side={PICTURE} />
      <div>
        <strong>{title}</strong>
        {option && option.title !== null && <span>{option.title}</span>}
        <span>{formatSize(size, units)}</span>
        {tooTall !== null && <span>{tooTall}</span>}
        <span role="status">{describeSale(reply, optionId)}</span>
        {product && <StoreLink product={product} />}
      </div>
    </div>
  );
}

function describeSale(reply: FromStores<StoreProduct | null>, optionId: string): string {
  if (reply.status !== "ready") {
    return reply.status === "loading" ? "Asking the store…" : "The store can't be reached right now";
  }
  const option = reply.data?.options.find(({ id }) => id === optionId);
  if (reply.data?.isSold !== true || option?.isSold !== true) {
    return "No longer sold";
  }
  return `${formatPrice(option)} · ${option.isInStock ? "In stock" : "Out of stock"}`;
}
