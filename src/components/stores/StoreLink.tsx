import type { ReactNode } from "react";

import type { StoreProduct } from "../../lib/store-furniture.ts";

export function StoreLink({ product: { url, store } }: { product: StoreProduct }): ReactNode {
  return (
    <a className="store-link" href={url} target="_blank" rel="noreferrer">
      See it at {store}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
