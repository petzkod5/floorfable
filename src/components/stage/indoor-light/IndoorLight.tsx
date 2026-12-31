import { invalidate, useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { ReactNode, RefObject } from "react";
import type { Camera, Group } from "three";

import type { Level } from "../../../lib/house/level.ts";
import { isUnderRoof } from "../../../lib/plan/roof.ts";
import { useQuality } from "../../quality/use-quality.ts";
import { exposure, USUAL_EXPOSURE } from "../effects/film-color.ts";
import type { EntryRef } from "../entry.ts";
import { longerIndoors } from "../photo/indoors.ts";
import type { SceneProps } from "../scene-props.ts";
import { EvenLamps } from "./EvenLamps.tsx";
import { adjustTo, LONGEST_FRAME } from "./eyes.ts";
import { cornerShare, evenShare, measuredShare } from "./light-atlas.ts";
import { LightKeeper } from "./light-keeper.ts";
import { FIRST_FADE_SECONDS } from "./shown-light.ts";
import { useAtlasInShaders } from "./use-atlas-in-shaders.ts";

type IndoorLightProps = { scene: SceneProps; home: RefObject<Group | null> };
type Eyes = { arrived: number; indoors: number };

const BEFORE_THE_BACKDROP = -0.6;
const AFTER_THE_LIGHTS = 0.2;
const CORNERS_WHEN_MEASURED = 0.45;
const UNMEASURED_AMONG_MEASURED = 0.5;

export function IndoorLight({ scene, home }: IndoorLightProps): ReactNode {
  const isHigh = useQuality() === "high";
  const { house, shown, walking, entry } = scene;
  return (
    <>
      {walking && <EvenLamps floor={shown ?? house.ground} entry={entry} />}
      {isHigh && <MeasuredLight scene={scene} home={home} />}
    </>
  );
}

function MeasuredLight({ scene, home }: IndoorLightProps): ReactNode {
  useAtlasInShaders();
  return scene.walking && <LightOnWalk scene={scene} home={home} />;
}

function LightOnWalk({
  scene: { house, shown, furniture, coats, flooring, entry },
  home,
}: IndoorLightProps): ReactNode {
  const keeper = useKeeper();
  const eyes = useRef<Eyes>({ arrived: 0, indoors: 1 });

  useEffect(() => stopMeasuring, []);

  useFrame(({ scene }) => {
    if (home.current) {
      keeper.current?.follow(home.current, scene, { house, furniture, coats, flooring });
    }
  }, AFTER_THE_LIGHTS);
  useFrame(({ camera }, delta) => {
    const light = keeper.current;
    if (!light) {
      return;
    }
    light.step(delta);
    const isAdjusting = adjustEyes(
      eyes.current,
      { hasLight: light.hasLight, isIndoors: isIndoors(shown ?? house.ground, camera, entry) },
      delta,
    );
    showShare(eyes.current, entry.current.progress);
    if (isAdjusting) {
      invalidate();
    }
  }, BEFORE_THE_BACKDROP);
  return null;
}

function useKeeper(): RefObject<LightKeeper | null> {
  const keeper = useRef<LightKeeper>(null);
  useLayoutEffect(() => {
    const made = new LightKeeper(invalidate);
    keeper.current = made;
    return () => {
      keeper.current = null;
      made.dispose();
    };
  }, []);
  return keeper;
}

function isIndoors({ cover }: Level, { position }: Camera, { current }: EntryRef): boolean {
  return current.progress < 1 || isUnderRoof(position, cover);
}

function adjustEyes(eyes: Eyes, seen: { hasLight: boolean; isIndoors: boolean }, delta: number): boolean {
  const seconds = Math.min(delta, LONGEST_FRAME);
  const before = { ...eyes };
  eyes.arrived = seen.hasLight ? Math.min(1, eyes.arrived + seconds / FIRST_FADE_SECONDS) : 0;
  eyes.indoors = adjustTo(seen.isIndoors, eyes.indoors, delta);
  return eyes.arrived !== before.arrived || eyes.indoors !== before.indoors;
}

function showShare({ arrived, indoors }: Eyes, progress: number): void {
  const longerInTheEnd = longerIndoors() ** (indoors * progress);
  const longer = 1 + (longerInTheEnd - 1) * arrived;
  exposure.value = USUAL_EXPOSURE * longer;
  measuredShare.value.setScalar((progress * longerInTheEnd) / longer).setW(progress);
  evenShare.value = (1 - (1 - UNMEASURED_AMONG_MEASURED) * arrived * progress) / longer;
  cornerShare.value = 1 - (1 - CORNERS_WHEN_MEASURED) * arrived * progress;
}

function stopMeasuring(): void {
  exposure.value = USUAL_EXPOSURE;
  measuredShare.value.setScalar(0);
  evenShare.value = 1;
  cornerShare.value = 1;
  invalidate();
}
