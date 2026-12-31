import { use } from "react";
import type { ReactNode } from "react";
import { createPortal } from "react-dom";

import { ApplianceNote } from "../../appliances/ApplianceNote.tsx";
import { CabinetNote } from "../../cabinets/CabinetNote.tsx";
import { ShowerNote } from "../../showers/ShowerNote.tsx";
import { ProductNote } from "../../stores/ProductNote.tsx";
import { PieceSlotContext } from "./piece-slot.ts";
import type { PieceOnPlan } from "./piece-slot.ts";

export function ChosenPiece({ piece, on, arranging }: PieceOnPlan): ReactNode {
  const note = <PieceNote piece={piece} on={on} arranging={arranging} />;
  const slot = use(PieceSlotContext);
  if (!slot) {
    return note;
  }
  return createPortal(
    <>
      {slot.renderFacts({ piece, on, arranging })}
      {note}
    </>,
    slot.box,
  );
}

function PieceNote({ piece, on, arranging }: PieceOnPlan): ReactNode {
  if (piece.kind === "cabinet") {
    return <CabinetNote key={piece.id} piece={piece} on={on} arranging={arranging} />;
  }
  if (piece.kind === "appliance") {
    return <ApplianceNote key={piece.id} piece={piece} on={on} arranging={arranging} />;
  }
  if (piece.kind === "fitted-shower") {
    return <ShowerNote key={piece.id} piece={piece} on={on} arranging={arranging} />;
  }
  return piece.kind === "product" && <ProductNote key={piece.productId} piece={piece} units={arranging.units} />;
}
