import { useThree } from "@react-three/fiber";
import { memo, useRef, useState } from "react";
import type { ReactNode } from "react";

import { isWorthSoftening } from "../../../lib/pixel-budget.ts";
import { useAmbientOcclusion } from "../../quality/use-ambient-occlusion.ts";
import { useDepthOfField } from "../../quality/use-depth-of-field.ts";
import { useQuality } from "../../quality/use-quality.ts";
import type { EntryRef } from "../entry.ts";
import type { MotionRef } from "../motion.ts";
import type { RiseRef } from "../rise.ts";
import { FocusPuller } from "./FocusPuller.tsx";
import { FrameWatch } from "./FrameWatch.tsx";
import { PaceWatch } from "./PaceWatch.tsx";
import { Picture } from "./Picture.tsx";

type EffectsProps = {
  motion: MotionRef;
  rise: RiseRef;
  entry: EntryRef;
  walking: boolean;
  isPainting: boolean;
  reach: number;
};

export const Effects = memo<EffectsProps>(EffectsView);

function EffectsView({ motion, rise, entry, walking, isPainting, reach }: EffectsProps): ReactNode {
  const isHigh = useQuality() === "high";
  const occlusion = useAmbientOcclusion();
  const isFocusing = useDepthOfField() === "on" && isHigh && walking;
  const walkFocus = useRef<{ distance: number } | null>(null);
  const isSofter = useThree(({ size, viewport }) => isWorthSoftening(size, viewport.dpr));
  const [hasBeenSofter, setHasBeenSofter] = useState(isSofter);
  if (isSofter && !hasBeenSofter) {
    setHasBeenSofter(true);
  }
  return (
    <>
      <Picture
        motion={motion}
        entry={entry}
        walking={walking}
        looks={{ isHigh, occlusion }}
        homeRadius={reach}
        walkFocus={walkFocus}
        hasSoft={hasBeenSofter}
      />
      {isFocusing && <FocusPuller focus={walkFocus} motion={motion} isPainting={isPainting} />}
      <PaceWatch motion={motion} rise={rise} />
      <FrameWatch motion={motion} />
    </>
  );
}
