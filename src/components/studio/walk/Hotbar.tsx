import Image from "next/image";
import type { ReactNode } from "react";

import { PICTURE_SIZE, pictureOf, pictureOfCabinet } from "../../../lib/plan/furniture/picture-of.ts";
import { ColorChip } from "../../stage/edit/ColorChip.tsx";
import type { StudioParts } from "../studio-parts.ts";
import { StoreIcon } from "../ToolIcons.tsx";
import type { BarItem } from "./hotbar.ts";
import { useHotbar } from "./use-hotbar.ts";

export function Hotbar({ studio }: { studio: StudioParts }): ReactNode {
  const slots = useHotbar(studio);
  const { hasSingleKeys } = studio.settings;
  return (
    <ol className="hotbar" aria-label="At hand">
      {slots.map(({ number, item, name, isInHand, use }) => (
        <li key={number}>
          <button type="button" title={name} aria-label={`${number}, ${name}`} aria-pressed={isInHand} onClick={use}>
            {item && <ItemPicture item={item} />}
            {hasSingleKeys && <kbd aria-hidden="true">{number}</kbd>}
          </button>
        </li>
      ))}
    </ol>
  );
}

function ItemPicture({ item }: { item: BarItem }): ReactNode {
  if (item.kind === "paint") {
    return <ColorChip color={item.color} />;
  }
  const { piece } = item;
  if (piece.kind === "product") {
    return <StoreIcon />;
  }
  return (
    <Image
      src={piece.kind === "simple" ? pictureOf(piece.type) : pictureOfCabinet(piece.type)}
      width={PICTURE_SIZE.width}
      height={PICTURE_SIZE.height}
      alt=""
      draggable={false}
    />
  );
}
