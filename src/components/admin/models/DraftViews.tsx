import { useEffect } from "react";
import type { ReactNode } from "react";

import type { Angles, ModelDrawer } from "./model-drawer.ts";
import { ModelPicture } from "./ModelPicture.tsx";
import { TurnableModel } from "./TurnableModel.tsx";
import { useDraftModel } from "./use-draft-model.ts";
import type { LetteredDraft } from "./use-review-actions.ts";

type DraftViewsProps = {
  lettered: LetteredDraft;
  drawer: ModelDrawer;
  onSeen: (draftId: string) => void;
  onTryAgain: () => void;
};

const SIDES: { side: string; angles: Angles }[] = [
  { side: "Front", angles: { around: 0, above: 0 } },
  { side: "Side", angles: { around: 90, above: 0 } },
  { side: "Back", angles: { around: 180, above: 0 } },
  { side: "Top", angles: { around: 0, above: 90 } },
];
const SIZE = { width: 360, height: 360 };

export function DraftViews({ lettered, drawer, onSeen, onTryAgain }: DraftViewsProps): ReactNode {
  const { letter, draft, quarterTurns } = lettered;
  const { model, problem } = useDraftModel(draft.id, drawer);

  useEffect(() => {
    if (model) {
      onSeen(draft.id);
    }
  }, [model, draft.id, onSeen]);

  if (problem) {
    return (
      <div className="model-missing desk-problem" role="alert">
        <p>{problem.text}</p>
        {problem.mayPass && (
          <button type="button" className="quiet" onClick={onTryAgain}>
            Load it again
          </button>
        )}
      </div>
    );
  }
  if (!model) {
    return <p className="model-missing">Loading…</p>;
  }
  return (
    <>
      <TurnableModel name={`model ${letter}`} drawer={drawer} model={model} quarterTurns={quarterTurns} />
      <div className="model-sides">
        {SIDES.map(({ side, angles }) => (
          <figure key={side}>
            <ModelPicture drawer={drawer} model={model} quarterTurns={quarterTurns} angles={angles} size={SIZE} />
            <figcaption>{side}</figcaption>
          </figure>
        ))}
      </div>
    </>
  );
}
