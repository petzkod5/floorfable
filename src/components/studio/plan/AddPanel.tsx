import type { ReactNode } from "react";

import { nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import { Switch } from "../../Switch.tsx";
import { SOURCE_NAMES } from "../dock/decorating-tools.ts";
import { useIsCompact } from "../use-is-compact.ts";
import { Pieces } from "./Pieces.tsx";
import type { PiecesProps } from "./Pieces.tsx";
import { SOURCES } from "./use-browsing.ts";

const CHOICES = SOURCES.map((source) => ({ value: source, label: SOURCE_NAMES[source].label }));

export function AddPanel({ home, poses, units, coming, adding }: PiecesProps): ReactNode {
  const { swapping, browsing, onKeep } = adding;
  const { source } = browsing.now;
  const isCompact = useIsCompact();
  return (
    <>
      <div className="add-source">
        <h2>{swapping ? `Swapping the ${nameOf(swapping, units)}` : SOURCE_NAMES[source].label}</h2>
        {swapping && (
          <button type="button" className="quiet" onClick={onKeep}>
            Keep it
          </button>
        )}
        {(isCompact || swapping) && (
          <Switch
            label="Where the furniture comes from"
            options={CHOICES}
            value={source}
            onChange={(next) => browsing.change({ source: next })}
          />
        )}
      </div>
      <Pieces home={home} poses={poses} units={units} coming={coming} adding={adding} />
    </>
  );
}
