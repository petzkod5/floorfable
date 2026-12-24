import { useThree } from "@react-three/fiber";
import type { EffectComposer } from "postprocessing";
import { memo, useCallback, useState } from "react";
import type { ReactNode } from "react";

import { isWorthSoftening } from "../../../lib/pixel-budget.ts";
import { useAmbientOcclusion } from "../../quality/use-ambient-occlusion.ts";
import { useQuality } from "../../quality/use-quality.ts";
import { useFirstFrame } from "../first-frame/use-first-frame.ts";
import type { MotionRef } from "../motion.ts";
import type { RiseRef } from "../rise.ts";
import { FrameWatch } from "./FrameWatch.tsx";
import { PaceWatch } from "./PaceWatch.tsx";
import { Picture } from "./Picture.tsx";
import { PlainMotion } from "./PlainMotion.tsx";
import { useTwoPictures } from "./use-two-pictures.ts";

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
  const { sharp, soft } = useTwoPictures(motion);
  const [composer, setComposer] = useState<EffectComposer | null>(null);
  useFirstFrame(composer);
  const first = useCallback(
    (next: EffectComposer | null) => {
      sharp(next);
      setComposer(next);
    },
    [sharp],
  );
  const focusReach = isHigh && !walking ? reach : null;
  return (
    <>
      <Picture ref={first} isHigh={isHigh} occlusion={occlusion} focusReach={focusReach} />
      {hasBeenSofter && <Picture ref={soft} isHigh={isHigh} occlusion={occlusion} focusReach={focusReach} />}
      <PlainMotion motion={motion} />
      <PaceWatch motion={motion} rise={rise} />
      <FrameWatch motion={motion} />
    </>
  );
}
