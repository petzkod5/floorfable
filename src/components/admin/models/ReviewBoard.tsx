import Image from "next/image";
import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";

import type { ModelReview } from "../../../lib/model-reviews.ts";
import { ChoiceBar } from "./ChoiceBar.tsx";
import { DraftCard } from "./DraftCard.tsx";
import { ModelDrawer } from "./model-drawer.ts";
import { ReviewHead } from "./ReviewHead.tsx";
import type { ModelChoices } from "./use-model-choices.ts";
import { useReviewActions } from "./use-review-actions.ts";

type ReviewBoardProps = { review: ModelReview; choices: ModelChoices };

const PHOTO_SIDE = 800;

export function ReviewBoard({ review, choices }: ReviewBoardProps): ReactNode {
  const { job, title, picture } = review;
  const { drafts, actions, onSeen } = useReviewActions(review, choices);
  const drawer = useMemo(() => new ModelDrawer(), []);
  useEffect(() => () => drawer.dispose(), [drawer]);
  return (
    <>
      <ReviewHead review={review} />
      <div key={job} className="model-review">
        <figure className="model-photo">
          <Image
            src={picture}
            alt={`The store's picture of ${title}`}
            width={PHOTO_SIDE}
            height={PHOTO_SIDE}
            referrerPolicy="no-referrer"
            unoptimized
          />
          <figcaption>Photo</figcaption>
        </figure>
        {drafts.map((lettered) => (
          <DraftCard key={lettered.draft.id} lettered={lettered} drawer={drawer} onSeen={onSeen} />
        ))}
      </div>
      <ChoiceBar actions={actions} isWorking={choices.isWorking} />
    </>
  );
}
