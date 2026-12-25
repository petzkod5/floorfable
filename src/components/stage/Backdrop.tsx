import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { ReactNode } from "react";
import { MathUtils } from "three";
import type { Color, Fog } from "three";

import { beforeFilm } from "./effects/before-film.ts";
import type { EntryRef } from "./entry.ts";
import type { Fade } from "./sky/sky.ts";
import { GRAPHITE } from "./stage-colors.ts";

const BEFORE_WHAT_MATCHES_IT = -0.5;

type BackdropProps = { outdoors: string; fade: Fade; fadeOutdoors?: Fade; walking: boolean; entry: EntryRef };

export function Backdrop({ outdoors, fade, fadeOutdoors = fade, walking, entry }: BackdropProps): ReactNode {
  const behind = useRef<Color>(null);
  const haze = useRef<Fog>(null);
  useFrame(() => {
    const share = walking ? entry.current.progress : 0;
    const now = behind.current?.lerpColors(beforeFilm(GRAPHITE), beforeFilm(outdoors), share);
    if (now && haze.current) {
      haze.current.color.copy(now);
      haze.current.near = MathUtils.lerp(fade[0], fadeOutdoors[0], share);
      haze.current.far = MathUtils.lerp(fade[1], fadeOutdoors[1], share);
    }
  }, BEFORE_WHAT_MATCHES_IT);
  return (
    <>
      <color ref={behind} attach="background" args={[GRAPHITE]} />
      <fog ref={haze} attach="fog" args={[GRAPHITE, ...fade]} />
    </>
  );
}
