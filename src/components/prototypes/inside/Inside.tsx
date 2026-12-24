"use client";

import { useMemo, useState } from "react";
import type { ReactNode } from "react";

import type { StageLook } from "../../stage/stage-look.ts";
import { PrototypeFrame } from "../shared/PrototypeFrame.tsx";
import { shotOfHome } from "../shared/shots.ts";
import { usePrototype } from "../shared/use-prototype.ts";
import { useShortcuts } from "../shared/use-shortcuts.ts";
import { Compass } from "./Compass.tsx";
import { Here } from "./Here.tsx";
import { Hour } from "./Hour.tsx";
import { Legend } from "./Legend.tsx";
import type { LegendItem } from "./Legend.tsx";
import { MapSheet } from "./MapSheet.tsx";

import styles from "./inside.module.css";

const NIGHT: StageLook = {
  backdrop: "#1b2126",
  cutEdge: "#0c0f12",
  ground: "sweep",
  cloth: "#1b2126",
  line: null,
  followsSky: false,
  shadow: 0.5,
  clay: null,
  isRoofed: true,
};
const INSET = { left: 0, right: 0, top: 30, bottom: 50 };

export function Inside(): ReactNode {
  const prototype = usePrototype({ isSunny: true, room: "Living room" });
  const { isWalking, isFurnished, setFurnished, walkIn, leave, booth } = prototype;
  const [open, setOpen] = useState<"map" | "time" | null>(null);
  const shot = useMemo(() => shotOfHome(prototype.plan, [-0.5, 0.8, 0.66], 34, INSET), [prototype.plan]);
  const toggle = (panel: "map" | "time"): void => setOpen(open === panel ? null : panel);

  const items: LegendItem[] = [
    { key: "m", label: "Map", isOn: open === "map", onPress: () => toggle("map") },
    { key: "t", label: "Time of day", isOn: open === "time", onPress: () => toggle("time") },
    { key: "f", label: "Furniture", isOn: isFurnished, onPress: () => setFurnished(!isFurnished) },
    { key: "p", label: "Photo", onPress: () => booth.current?.takePhoto() },
    { key: "v", label: isWalking ? "From above" : "Go inside", onPress: isWalking ? leave : walkIn },
  ];
  useShortcuts(Object.fromEntries(items.map(({ key, onPress }) => [key, onPress])));

  return (
    <PrototypeFrame prototype={prototype} skin={styles["root"]} look={NIGHT} shot={shot}>
      <div className={styles["shade"]} />
      {isWalking && <Compass prototype={prototype} />}
      {isWalking && <Here prototype={prototype} />}
      <Legend items={items} />
      {open === "time" && <Hour prototype={prototype} />}
      {open === "map" && <MapSheet prototype={prototype} onClose={() => setOpen(null)} />}
    </PrototypeFrame>
  );
}
