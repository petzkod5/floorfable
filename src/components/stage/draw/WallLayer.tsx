import type { ReactNode } from "react";

import type { Sketch } from "../../../lib/draw/sketch.ts";
import type { WallDraft } from "../../../lib/draw/wall-draft.ts";
import type { Units } from "../../../lib/plan/units.ts";
import type { Drawing } from "./drawing.ts";
import type { WallKeys } from "./use-wall-keys.ts";
import { Lengths, WallDraftMark } from "./WallDraftMark.tsx";
import { LineHandles, WallLines } from "./WallLines.tsx";

type WallLayerProps = {
  drawing: Drawing;
  keys: WallKeys;
  draft: WallDraft | null;
  after: Sketch | null;
  refusal: string | null;
  typed: string;
  units: Units;
  pixelsPerMeter: number;
};

export function WallLayer(props: WallLayerProps): ReactNode {
  const { drawing, keys, draft, after, refusal, typed, units, pixelsPerMeter } = props;
  const { sketch, walls, tool } = drawing;
  return (
    <>
      {tool === "choose" && (
        <WallLines walls={walls} sketch={sketch} units={units} pixelsPerMeter={pixelsPerMeter} keys={keys} />
      )}
      {draft ? (
        <WallDraftMark
          draft={draft}
          built={after}
          refusal={refusal}
          typed={typed}
          units={units}
          pixelsPerMeter={pixelsPerMeter}
        />
      ) : (
        walls.chosen && (
          <>
            <LineHandles line={walls.chosen.line} pixelsPerMeter={pixelsPerMeter} />
            <Lengths line={walls.chosen.line} sketch={sketch} units={units} pixelsPerMeter={pixelsPerMeter} />
          </>
        )
      )}
    </>
  );
}
