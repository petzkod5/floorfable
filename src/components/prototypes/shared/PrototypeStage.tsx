import { useEffect, useMemo, useRef } from "react";
import type { ReactNode, RefObject } from "react";

import { CameraGuide } from "../../stage/CameraGuide.tsx";
import type { Shot } from "../../stage/framing.ts";
import { PoseProbe } from "../../stage/PoseProbe.tsx";
import { StageLookContext } from "../../stage/stage-look.ts";
import type { StageLook } from "../../stage/stage-look.ts";
import { Stage } from "../../stage/Stage.tsx";
import type { Prototype } from "./use-prototype.ts";

import styles from "./base.module.css";

type PrototypeStageProps = { prototype: Prototype; look: StageLook; shot: Shot; children?: ReactNode };

const CUT_MILLISECONDS = 380;

export function PrototypeStage({ prototype, look, shot, children }: PrototypeStageProps): ReactNode {
  const { plan, mode, units, isSunny, sun, isFurnished, arrangement } = prototype;
  const { landing, steer, poses, booth, decorating, walkInto, leave } = prototype;
  const frame = useSoftCut(landing);
  const extras = useMemo(
    () => (
      <>
        <PoseProbe poses={poses} />
        {mode === "model" && <CameraGuide shot={shot} />}
        {mode === "model" && children}
      </>
    ),
    [poses, mode, shot, children],
  );
  return (
    <div ref={frame} className={styles["stage"]}>
      <StageLookContext value={look}>
        <Stage
          plan={plan}
          arrangement={arrangement}
          mode={mode}
          units={units}
          sun={isSunny ? sun : null}
          furnished={isFurnished}
          canTakePhotos
          decorating={decorating}
          direction={{ landing, steer, extras, onPickRoom: walkInto }}
          booth={booth}
          onLeaveWalk={leave}
        />
      </StageLookContext>
    </div>
  );
}

function useSoftCut(landing: Prototype["landing"]): RefObject<HTMLDivElement | null> {
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (landing?.isInstant === true) {
      frame.current?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: CUT_MILLISECONDS, easing: "ease-out" });
    }
  }, [landing]);
  return frame;
}
