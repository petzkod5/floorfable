import type { ReactNode } from "react";

import type { Shot } from "../../stage/framing.ts";
import type { StageLook } from "../../stage/stage-look.ts";
import { HomeMenu } from "./HomeMenu.tsx";
import { PrototypeStage } from "./PrototypeStage.tsx";
import type { Prototype } from "./use-prototype.ts";
import { withVariable } from "./with-variable.ts";

import styles from "./base.module.css";

type PrototypeFrameProps = {
  prototype: Prototype;
  seen?: Prototype;
  skin: string | undefined;
  look: StageLook;
  shot: Shot;
  back?: string;
  inScene?: ReactNode;
  isRoom?: boolean;
  children: ReactNode;
};

export function PrototypeFrame(props: PrototypeFrameProps): ReactNode {
  const { prototype, seen = prototype, skin = "", look, shot, back, inScene, isRoom = false, children } = props;
  return (
    <main
      className={`${styles["root"]} ${skin}`}
      style={back === undefined ? undefined : withVariable("--back", back)}
      data-inside={prototype.isWalking}
      data-room={isRoom}
    >
      <PrototypeStage prototype={seen} look={look} shot={shot}>
        {inScene}
      </PrototypeStage>
      <div className={styles["home"]}>
        <HomeMenu prototype={prototype} />
      </div>
      {children}
    </main>
  );
}
