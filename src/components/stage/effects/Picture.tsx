import { useThree } from "@react-three/fiber";
import { EffectComposer, ToneMapping } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import type { Effect, EffectComposer as Composer } from "postprocessing";
import { useEffect, useMemo } from "react";
import type { ReactNode, Ref } from "react";

import type { OcclusionLevel } from "../../../lib/quality.ts";
import { asPerspective } from "../perspective.ts";
import { CornerShade } from "./corner-shade.ts";
import type { Shade } from "./corner-shade.ts";
import { FilmColor } from "./film-color.ts";
import { HomeFocus } from "./home-focus.ts";
import { WindowGlow } from "./window-glow.ts";

type PictureProps = { ref: Ref<Composer>; isHigh: boolean; occlusion: OcclusionLevel; focusReach: number | null };

const SHADES: Record<OcclusionLevel, Shade | null> = {
  off: null,
  low: { radius: 0.9, strength: 2.4, samples: 12 },
  high: { radius: 1.2, strength: 3.2, samples: 24 },
};

export function Picture({ ref, isHigh, occlusion, focusReach }: PictureProps): ReactNode {
  const shade = SHADES[occlusion];
  const buffers = isHigh || shade ? "with-depth" : "color-only";
  return (
    <EffectComposer key={buffers} ref={ref} multisampling={4}>
      {shade && <Corners shade={shade} />}
      {focusReach !== null && <Focus reach={focusReach} />}
      {isHigh && <Glow />}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Film />
    </EffectComposer>
  );
}

function Corners({ shade }: { shade: Shade }): ReactNode {
  const camera = asPerspective(useThree((state) => state.camera));
  const effect = useMemo(() => new CornerShade(camera, shade), [camera, shade]);
  return <OwnedEffect effect={effect} />;
}

function Focus({ reach }: { reach: number }): ReactNode {
  const camera = asPerspective(useThree((state) => state.camera));
  const effect = useMemo(() => new HomeFocus(camera, reach), [camera, reach]);
  return <OwnedEffect effect={effect} />;
}

function Glow(): ReactNode {
  const effect = useMemo(() => new WindowGlow(), []);
  return <OwnedEffect effect={effect} />;
}

function Film(): ReactNode {
  const effect = useMemo(() => new FilmColor(), []);
  return <OwnedEffect effect={effect} />;
}

function OwnedEffect({ effect }: { effect: Effect }): ReactNode {
  useEffect(() => () => effect.dispose(), [effect]);
  return <primitive object={effect} />;
}
