import type { ReactNode } from "react";

import {
  BACKSPLASH_PATTERNS,
  firstBacksplashOn,
  GROUT_COLORS,
  hasGrout,
  PATTERN_NAMES,
  turnShown,
  turnsOf,
} from "../../lib/plan/furniture/backsplashes.ts";
import type { Backsplash, BacksplashHeight, BacksplashPattern } from "../../lib/plan/furniture/backsplashes.ts";
import { TILE_COLORS } from "../../lib/plan/furniture/showers.ts";
import { groutInContrastTo } from "../stage/products/grout-color.ts";
import { Switch } from "../Switch.tsx";
import { ColorRow } from "./ColorRow.tsx";
import { LookRow } from "./LookRow.tsx";
import { PatternPicture } from "./PatternPicture.tsx";
import { TurnSwitch } from "./TurnSwitch.tsx";

type BacksplashChoiceProps = {
  chosen: Backsplash | undefined;
  isLow?: boolean;
  onChoose: (backsplash: Backsplash | null) => void;
};

const HEIGHTS: { value: BacksplashHeight; label: string }[] = [
  { value: "low", label: "Low" },
  { value: "standard", label: "Standard" },
  { value: "ceiling", label: "To the ceiling" },
];

const AUTOMATIC = [{ value: "automatic", label: "Goes with the tiles" }];

export function BacksplashChoice({ chosen, isLow = false, onChoose }: BacksplashChoiceProps): ReactNode {
  const choosePattern = (pattern: BacksplashPattern): void =>
    onChoose({ ...(chosen ?? firstBacksplashOn(isLow)), pattern });
  return (
    <>
      <LookRow label="Backsplash" />
      <div className="backsplash-patterns" role="group" aria-label="Backsplash">
        <button type="button" aria-pressed={!chosen} onClick={() => onChoose(null)}>
          <PatternPicture pattern={null} />
          None
        </button>
        {BACKSPLASH_PATTERNS.map((pattern) => (
          <button
            key={pattern}
            type="button"
            aria-pressed={chosen?.pattern === pattern}
            onClick={() => choosePattern(pattern)}
          >
            <PatternPicture pattern={pattern} />
            {PATTERN_NAMES[pattern]}
          </button>
        ))}
      </div>
      {chosen && <BacksplashLook chosen={chosen} onChoose={onChoose} />}
    </>
  );
}

function BacksplashLook({ chosen, onChoose }: BacksplashChoiceProps & { chosen: Backsplash }): ReactNode {
  const { pattern, color, grout, height } = chosen;
  return (
    <>
      <LookRow label="Height">
        <Switch
          label="Height of the backsplash"
          options={HEIGHTS}
          value={height}
          onChange={(next) => onChoose({ ...chosen, height: next })}
        />
      </LookRow>
      <ColorRow
        label="Color of the backsplash"
        swatches={TILE_COLORS}
        chosen={color}
        onChoose={(next) => onChoose({ ...chosen, color: next })}
      />
      {hasGrout(pattern) && (
        <>
          <LookRow label="Tiles turned by">
            <TurnSwitch
              turns={turnsOf(pattern)}
              turned={turnShown(chosen)}
              onTurn={(next) => onChoose({ ...chosen, turned: next })}
            />
          </LookRow>
          <LookRow label="Grout">
            <Switch
              label="Grout"
              options={AUTOMATIC}
              value={grout ?? "automatic"}
              onChange={() => onChoose({ ...chosen, grout: null })}
            />
          </LookRow>
          <ColorRow
            label="Color of the grout"
            swatches={GROUT_COLORS}
            chosen={grout ?? groutInContrastTo(color)}
            isChosen={grout !== null}
            onChoose={(next) => onChoose({ ...chosen, grout: next })}
          />
        </>
      )}
    </>
  );
}
