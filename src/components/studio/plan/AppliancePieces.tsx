import { useRef } from "react";
import type { ReactNode } from "react";

import type { ArrangedPiece } from "../../../lib/arrangement.ts";
import {
  APPLIANCE_TYPES,
  APPLIANCES,
  changeType,
  FIRST_APPLIANCE,
  optionsOf,
} from "../../../lib/plan/furniture/appliances.ts";
import type { Appliance, ApplianceLook, ApplianceType } from "../../../lib/plan/furniture/appliances.ts";
import { countertopAfter } from "../../../lib/plan/furniture/change-look.ts";
import { asSentence } from "../../../lib/plan/furniture/describe-arranging.ts";
import { newAppliancePiece } from "../../../lib/plan/furniture/new-piece.ts";
import { pictureOfAppliance } from "../../../lib/plan/furniture/picture-of.ts";
import type { Units } from "../../../lib/plan/units.ts";
import { ApplianceLooks } from "../../appliances/ApplianceLooks.tsx";
import { ApplianceSizes } from "../../appliances/ApplianceSizes.tsx";
import { isPointed } from "../../keys.ts";
import { useBorrowedFocus } from "../../use-borrowed-focus.ts";
import { BuiltInKinds } from "./BuiltInKinds.tsx";
import { KindTile } from "./KindTile.tsx";
import type { Adding } from "./use-adding.ts";

type AppliancePiecesProps = { units: Units; coming: ArrangedPiece | null; adding: Adding };

export function AppliancePieces({ units, coming, adding }: AppliancePiecesProps): ReactNode {
  const { swapping, browsing, onPick } = adding;
  const box = useRef<HTMLDivElement>(null);
  useBorrowedFocus(box, swapping !== null);
  const appliance = browsing.now.appliance ?? FIRST_APPLIANCE;

  function dragOut(type: ApplianceType): void {
    const next = changeType(appliance, type);
    browsing.change({ appliance: next });
    if (!swapping) {
      onPick(newAppliancePiece(next), true);
    }
  }

  function change(next: Appliance): void {
    browsing.change({ appliance: next });
    if (coming?.kind === "appliance") {
      onPick(newAppliancePiece(next), true);
    }
  }

  function changeLook(look: ApplianceLook): void {
    const { finish, backsplash: _, ...options } = look;
    const countertop = countertopAfter(appliance, look);
    const chosen = optionsOf(appliance.type, { ...appliance, ...options, countertop });
    change({ ...appliance, finish: finish ?? appliance.finish, ...chosen });
  }

  return (
    <div ref={box} className="cabinets" tabIndex={-1}>
      <ul className="piece-tiles" aria-label="Kinds of appliances">
        {APPLIANCE_TYPES.map((type) => (
          <li key={type}>
            <KindTile
              name={asSentence(APPLIANCES[type].name)}
              picture={pictureOfAppliance(type)}
              isChosen={type === appliance.type}
              onChoose={() => change(changeType(appliance, type))}
              onDrag={() => dragOut(type)}
            />
          </li>
        ))}
      </ul>
      <BuiltInKinds finish={appliance.finish} coming={coming} adding={adding} />
      <ApplianceSizes
        appliance={appliance}
        units={units}
        onChange={(changed) => change({ ...appliance, ...changed })}
      />
      <ApplianceLooks appliance={appliance} onChange={changeLook} />
      <button
        type="button"
        className="primary"
        onClick={({ nativeEvent }) => onPick(newAppliancePiece(appliance), isPointed(nativeEvent))}
      >
        {swapping ? "Swap it in" : "Place it"}
      </button>
    </div>
  );
}
