import type { ReactNode } from "react";

import type { DesignedPiece } from "../../../lib/design/design.ts";
import { formatPrice } from "../../../lib/store-furniture.ts";
import { withKeys } from "../../../lib/with-keys.ts";
import { SettingsSection } from "../../settings/SettingsSection.tsx";
import { describeMissing } from "./describe-design.ts";
import { useDesigner } from "./designer-context.ts";
import { byRoom, describePreview } from "./preview.ts";
import type { Preview } from "./preview.ts";
import { PreviewChoice } from "./PreviewChoice.tsx";

export function DesignPreview(): ReactNode {
  const { preview, homes } = useDesigner();
  if (!preview) {
    return null;
  }
  const { design } = preview;
  return (
    <>
      <strong>{describePreview(preview)}</strong>
      <p>{design.summary}</p>
      <div className="design-choice">
        <PreviewChoice />
      </div>
      <p className="setting-note">This is a preview. Nothing is saved until you keep it.</p>
      {byRoom(preview, homes.home).map(({ storey, room, name, pieces }) => (
        <SettingsSection key={`${storey} ${room}`} title={name}>
          <PieceList pieces={pieces} currency={design.currency} />
        </SettingsSection>
      ))}
      <MissingList preview={preview} />
    </>
  );
}

function PieceList({ pieces, currency }: { pieces: DesignedPiece[]; currency: string }): ReactNode {
  return (
    <ul className="design-pieces">
      {pieces.map(({ piece, price, reason }) => (
        <li key={piece.id}>
          <span>{piece.title}</span>
          <span className="price">{formatPrice({ price, currency })}</span>
          <small>{reason}</small>
        </li>
      ))}
    </ul>
  );
}

function MissingList({ preview: { design, leftOut } }: { preview: Preview }): ReactNode {
  const missing = [
    ...design.missing.map((one) => describeMissing(one)),
    ...leftOut.map(({ piece }) => `${piece.title}: doesn't fit since you changed the home`),
  ];
  return (
    missing.length > 0 && (
      <SettingsSection title="What's missing">
        <ul className="design-missing">
          {withKeys(missing, (words) => words).map(({ key, item }) => (
            <li key={key}>{item}</li>
          ))}
        </ul>
      </SettingsSection>
    )
  );
}
