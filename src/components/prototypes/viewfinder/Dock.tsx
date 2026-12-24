import type { ReactNode } from "react";

import { Glyph } from "../shared/Glyph.tsx";
import type { GlyphName } from "../shared/Glyph.tsx";
import type { Prototype } from "../shared/use-prototype.ts";

import styles from "./dock.module.css";

export type PanelName = "light" | "rooms" | "tune";

type DockProps = {
  prototype: Prototype;
  isFlat: boolean;
  panel: PanelName | null;
  onLook: (flat: boolean) => void;
  onToggle: (name: PanelName) => void;
};

export function Dock({ prototype, isFlat, panel, onLook, onToggle }: DockProps): ReactNode {
  const { isWalking, isSunny, isFurnished, setFurnished, walkIn, booth } = prototype;
  const shown = isWalking ? "walk" : findOverview(isFlat);
  return (
    <div className={styles["dock"]} role="toolbar" aria-label="View and tools">
      <div className={styles["views"]} data-shown={shown} role="group" aria-label="View">
        <ViewButton name="plan" label="Plan" isOn={shown === "plan"} onClick={() => onLook(true)} />
        <ViewButton name="model" label="Model" isOn={shown === "model"} onClick={() => onLook(false)} />
        <ViewButton name="walk" label="Walk" isOn={shown === "walk"} onClick={walkIn} />
      </div>
      <span className={styles["rule"]} />
      <Tool
        name="sun"
        label="Light"
        shortcut="L"
        isOpen={panel === "light"}
        isLit={isSunny}
        onClick={() => onToggle("light")}
      />
      <Tool
        name="sofa"
        label="Furniture"
        shortcut="F"
        isPressed={isFurnished}
        onClick={() => setFurnished(!isFurnished)}
      />
      <Tool name="rooms" label="Rooms" shortcut="R" isOpen={panel === "rooms"} onClick={() => onToggle("rooms")} />
      <Tool name="tune" label="Settings" isOpen={panel === "tune"} onClick={() => onToggle("tune")} />
      <span className={styles["rule"]} />
      <Tool name="camera" label="Take a photo" shortcut="P" onClick={() => booth.current?.takePhoto()} />
    </div>
  );
}

function findOverview(isFlat: boolean): "plan" | "model" {
  return isFlat ? "plan" : "model";
}

type ViewButtonProps = { name: GlyphName; label: string; isOn: boolean; onClick: () => void };

function ViewButton({ name, label, isOn, onClick }: ViewButtonProps): ReactNode {
  return (
    <button type="button" aria-pressed={isOn} onClick={onClick}>
      <Glyph name={name} size={16} />
      {label}
    </button>
  );
}

type ToolProps = {
  name: GlyphName;
  label: string;
  shortcut?: string;
  isOpen?: boolean;
  isPressed?: boolean;
  isLit?: boolean;
  onClick: () => void;
};

function Tool({ name, label, shortcut, isOpen, isPressed, isLit = false, onClick }: ToolProps): ReactNode {
  return (
    <button
      type="button"
      className={styles["tool"]}
      aria-label={label}
      aria-expanded={isOpen}
      aria-pressed={isPressed}
      data-lit={isLit}
      onClick={onClick}
    >
      <Glyph name={name} />
      <span className={styles["tip"]} aria-hidden="true">
        {label}
        {shortcut !== undefined && <kbd>{shortcut}</kbd>}
      </span>
    </button>
  );
}
