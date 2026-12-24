"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";

import type { StageLook } from "../../stage/stage-look.ts";
import { Compass } from "../inside/Compass.tsx";
import { Here } from "../inside/Here.tsx";
import { PrototypeFrame } from "../shared/PrototypeFrame.tsx";
import { shotOfHome, STRAIGHT_DOWN } from "../shared/shots.ts";
import { usePrototype } from "../shared/use-prototype.ts";
import { useShortcuts } from "../shared/use-shortcuts.ts";
import { Dock } from "./Dock.tsx";
import type { PanelName } from "./Dock.tsx";
import { DockPanel } from "./DockPanel.tsx";

import styles from "./viewfinder.module.css";

const GRAPHITE: StageLook = {
  backdrop: "#2b2e33",
  cutEdge: "#0c0d0f",
  ground: "sweep",
  cloth: "#2b2e33",
  line: null,
  followsSky: false,
  shadow: 0.55,
  clay: null,
  isRoofed: true,
};
const FROM_THE_CORNER = [0.46, 0.86, 0.69] as const;
const INSET = { left: 0, right: 0, top: 20, bottom: 70 };

export function Viewfinder(): ReactNode {
  const prototype = usePrototype({ isSunny: false });
  const { plan, isWalking, isFurnished, setFurnished, walkIn, leave, booth } = prototype;
  const [isFlat, setIsFlat] = useState(false);
  const [panel, setPanel] = useState<PanelName | null>(null);
  const shot = useMemo(() => shotOfHome(plan, isFlat ? STRAIGHT_DOWN : FROM_THE_CORNER, 34, INSET), [plan, isFlat]);

  const toggle = (name: PanelName): void => setPanel((now) => (now === name ? null : name));
  const look = (flat: boolean): void => {
    setIsFlat(flat);
    leave();
  };
  useShortcuts({
    1: () => look(true),
    2: () => look(false),
    3: walkIn,
    l: () => toggle("light"),
    r: () => toggle("rooms"),
    f: () => setFurnished(!isFurnished),
    p: () => booth.current?.takePhoto(),
  });

  return (
    <PrototypeFrame prototype={prototype} skin={styles["viewfinder"]} look={GRAPHITE} shot={shot}>
      {isWalking && <Compass prototype={prototype} />}
      {isWalking && <Here prototype={prototype} />}
      <div className={styles["bottom"]}>
        {panel && <DockPanel name={panel} prototype={prototype} />}
        <Dock prototype={prototype} isFlat={isFlat} panel={panel} onLook={look} onToggle={toggle} />
      </div>
    </PrototypeFrame>
  );
}
