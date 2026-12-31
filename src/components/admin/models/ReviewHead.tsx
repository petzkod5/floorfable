import type { ReactNode } from "react";

import type { ModelReview } from "../../../lib/model-reviews.ts";

export function ReviewHead({ review: { title, store, address, size, isPlaced } }: { review: ModelReview }): ReactNode {
  return (
    <header className="model-head">
      <h2>{title}</h2>
      <p>
        {address === null ? (
          store
        ) : (
          <a href={address} target="_blank" rel="noreferrer">
            {store}
          </a>
        )}
        {size && <span>{describeSize(size)}</span>}
        {isPlaced && <span>In somebody&apos;s home</span>}
      </p>
    </header>
  );
}

function describeSize({ width, depth, height }: NonNullable<ModelReview["size"]>): string {
  const [wide, deep, high] = [width, depth, height].map((metres) => Math.round(metres * 100));
  return `${wide} cm wide, ${deep} deep, ${high} high`;
}
