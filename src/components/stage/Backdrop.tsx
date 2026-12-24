import { useFrame } from "@react-three/fiber";
import { useRef } from "react";
import type { ReactNode } from "react";
import { MathUtils } from "three";
import type { Color, Fog } from "three";

import type { EntryRef } from "./entry.ts";
import { GRAPHITE_BACKDROP } from "./graphite.ts";
import type { Fade } from "./sky/sky.ts";

type BackdropProps = { outdoors: Color; fade: Fade; fadeOutdoors?: Fade; walking: boolean; entry: EntryRef };

export function Backdrop({ outdoors, fade, fadeOutdoors = fade, walking, entry }: BackdropProps): ReactNode {
  const behind = useRef<Color>(null);
  const haze = useRef<Fog>(null);
  useFrame(() => {
    const share = walking ? entry.current.progress : 0;
    const now = behind.current?.lerpColors(GRAPHITE_BACKDROP, outdoors, share);
    if (now && haze.current) {
      haze.current.color.copy(now);
      haze.current.near = MathUtils.lerp(fade[0], fadeOutdoors[0], share);
      haze.current.far = MathUtils.lerp(fade[1], fadeOutdoors[1], share);
    }
  });
  return (
    <>
      <color ref={behind} attach="background" args={[GRAPHITE_BACKDROP]} />
      <fog ref={haze} attach="fog" args={[GRAPHITE_BACKDROP, ...fade]} />
    </>
  );
}
