import { useThree } from "@react-three/fiber";
import { memo, useState } from "react";
import type { ReactNode } from "react";

import { isWorthSoftening } from "../../../lib/pixel-budget.ts";
import { useAmbientOcclusion } from "../../quality/use-ambient-occlusion.ts";
import { useQuality } from "../../quality/use-quality.ts";
import type { MotionRef } from "../motion.ts";
import type { RiseRef } from "../rise.ts";
import { FrameWatch } from "./FrameWatch.tsx";
import { PaceWatch } from "./PaceWatch.tsx";
import { Picture } from "./Picture.tsx";

type EffectsProps = { motion: MotionRef; rise: RiseRef; walking: boolean; reach: number };

export const Effects = memo<EffectsProps>(EffectsView);

function EffectsView({ motion, rise, walking, reach }: EffectsProps): ReactNode {
  const isHigh = useQuality() === "high";
  const occlusion = useAmbientOcclusion();
  const isSofter = useThree(({ size, viewport }) => isWorthSoftening(size, viewport.dpr));
  const [hasBeenSofter, setHasBeenSofter] = useState(isSofter);
  if (isSofter && !hasBeenSofter) {
    setHasBeenSofter(true);
  }
  return (
    <>
      <Picture
        motion={motion}
        looks={{ isHigh, occlusion }}
        focusReach={isHigh && !walking ? reach : null}
        hasSoft={hasBeenSofter}
      />
      <PaceWatch motion={motion} rise={rise} />
      <FrameWatch motion={motion} />
    </>
  );
}
