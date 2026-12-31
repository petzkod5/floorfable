import { useRef } from "react";
import type { ReactNode } from "react";

import { nameOf } from "../../../lib/plan/furniture/describe-arranging.ts";
import { CloseIcon } from "../../Icons.tsx";
import { KeyHints } from "../../KeyHints.tsx";
import type { KeyHint } from "../../KeyHints.tsx";
import { useBorrowedFocus } from "../../use-borrowed-focus.ts";
import { usePressOutside } from "../../use-press-outside.ts";
import { SOURCE_NAMES } from "../dock/decorating-tools.ts";
import { panelId } from "../dock/use-open-panel.ts";
import type { StudioParts } from "../studio-parts.ts";
import { FurnitureMissing } from "./FurnitureMissing.tsx";
import { PieceDetails } from "./PieceDetails.tsx";
import { Pieces } from "./Pieces.tsx";
import type { Adding } from "./use-adding.ts";
import { SOURCES } from "./use-browsing.ts";

type FurnitureWindowProps = { studio: StudioParts };

const ID = panelId("add");
const STAYS_OPEN = `#${ID}, .walk-hud`;

export function FurnitureWindow({ studio }: FurnitureWindowProps): ReactNode {
  const { homes, settings, panel, arranging, adding } = studio;
  const { close } = panel;
  const { home, poses } = homes;
  const { units, furnishing, hasSingleKeys } = settings;
  const { swapping, browsing, pointed } = adding;
  const box = useRef<HTMLDivElement>(null);
  useBorrowedFocus(box, true);
  usePressOutside(STAYS_OPEN, close);
  const isSimple = browsing.now.source === "simple";

  return (
    <div
      ref={box}
      id={ID}
      className={isSimple ? "panel furniture-window with-details" : "panel furniture-window"}
      role="dialog"
      aria-label={swapping ? "Swap furniture" : "Add furniture"}
      tabIndex={-1}
    >
      <SourceTabs browsing={browsing} />
      <div className="panel-scroll">
        {swapping && <h2>Swapping the {nameOf(swapping, units)}</h2>}
        {furnishing.isMissing ? (
          <FurnitureMissing furnishing={furnishing} />
        ) : (
          <Pieces home={home} poses={poses} units={units} coming={arranging?.coming ?? null} adding={adding} />
        )}
      </div>
      {isSimple && <PieceDetails piece={pointed} units={units} />}
      <KeyHints hints={hintsFor(hasSingleKeys, swapping === null)} />
      <button type="button" className="closes-window" aria-label="Close" onClick={close}>
        <CloseIcon />
      </button>
    </div>
  );
}

function SourceTabs({ browsing: { now, change } }: Pick<Adding, "browsing">): ReactNode {
  return (
    <div className="source-tabs" role="group" aria-label="Where the furniture comes from">
      {SOURCES.map((source) => {
        const { label, Icon } = SOURCE_NAMES[source];
        return (
          <button key={source} type="button" aria-pressed={now.source === source} onClick={() => change({ source })}>
            <Icon />
            {label}
          </button>
        );
      })}
    </div>
  );
}

function hintsFor(hasSingleKeys: boolean, isAdding: boolean): KeyHint[] {
  return [
    { keys: ["Click"], does: isAdding ? "Take it" : "Swap it in" },
    ...(hasSingleKeys ? [{ keys: ["1–9"], does: "Keep it at hand" }] : []),
    { keys: hasSingleKeys ? ["Q", "Esc"] : ["Esc"], does: "Close" },
  ];
}
