import { invalidate, useFrame } from "@react-three/fiber";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { ReactNode, RefObject } from "react";
import type { Camera, Group } from "three";

import type { House } from "../../../lib/house/house.ts";
import { isUnderRoof } from "../../../lib/plan/roof.ts";
import { useQuality } from "../../quality/use-quality.ts";
import { exposure, USUAL_EXPOSURE } from "../effects/film-color.ts";
import type { EntryRef } from "../entry.ts";
import { INDOOR_EXPOSURE } from "../photo/indoors.ts";
import type { SceneProps } from "../scene-props.ts";
import { cornerShare, evenShare, measuredShare } from "./light-atlas.ts";
import { LightKeeper } from "./light-keeper.ts";
import { FIRST_FADE_SECONDS } from "./shown-light.ts";
import { useAtlasInShaders } from "./use-atlas-in-shaders.ts";

type IndoorLightProps = { scene: SceneProps; home: RefObject<Group | null> };
type Eyes = { arrived: number; indoors: number };

const BEFORE_THE_BACKDROP = -0.6;
const AFTER_THE_LIGHTS = 0.2;
const SECONDS_TO_ADJUST = 0.8;
const CORNERS_WHEN_MEASURED = 0.45;
const LONGEST_FRAME = 1 / 30;

export function IndoorLight({ scene, home }: IndoorLightProps): ReactNode {
  const isHigh = useQuality() === "high";
  return isHigh && <MeasuredLight scene={scene} home={home} />;
}

function MeasuredLight({ scene: { house, furniture, coats, walking, entry }, home }: IndoorLightProps): ReactNode {
  useAtlasInShaders();
  return walking && <LightOnWalk house={house} furniture={furniture} coats={coats} entry={entry} home={home} />;
}

type LightOnWalkProps = Pick<SceneProps, "house" | "furniture" | "coats" | "entry"> & Pick<IndoorLightProps, "home">;

function LightOnWalk({ house, furniture, coats, entry, home }: LightOnWalkProps): ReactNode {
  const keeper = useKeeper();
  const eyes = useRef<Eyes>({ arrived: 0, indoors: 1 });

  useEffect(() => stopMeasuring, []);

  useFrame(({ scene }) => {
    if (home.current) {
      keeper.current?.follow(home.current, scene, { house, furniture, coats });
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
      { hasLight: light.hasLight, isIndoors: isIndoors(house, camera, entry) },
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

function isIndoors({ levels }: House, { position }: Camera, { current }: EntryRef): boolean {
  const here = levels.findLast(({ base }) => base <= position.y);
  return current.progress < 1 || (here !== undefined && isUnderRoof(position, here.cover));
}

function adjustEyes(eyes: Eyes, seen: { hasLight: boolean; isIndoors: boolean }, delta: number): boolean {
  const seconds = Math.min(delta, LONGEST_FRAME);
  const before = { ...eyes };
  eyes.arrived = seen.hasLight ? Math.min(1, eyes.arrived + seconds / FIRST_FADE_SECONDS) : 0;
  const way = seen.isIndoors ? seconds : -seconds;
  eyes.indoors = Math.min(1, Math.max(0, eyes.indoors + way / SECONDS_TO_ADJUST));
  return eyes.arrived !== before.arrived || eyes.indoors !== before.indoors;
}

function showShare({ arrived, indoors }: Eyes, progress: number): void {
  const longer = 1 + (INDOOR_EXPOSURE - 1) * arrived * indoors * progress;
  exposure.value = USUAL_EXPOSURE * longer;
  measuredShare.value = progress;
  evenShare.value = 1 / longer;
  cornerShare.value = 1 - (1 - CORNERS_WHEN_MEASURED) * arrived * progress;
}

function stopMeasuring(): void {
  exposure.value = USUAL_EXPOSURE;
  measuredShare.value = 0;
  evenShare.value = 1;
  cornerShare.value = 1;
  invalidate();
}
