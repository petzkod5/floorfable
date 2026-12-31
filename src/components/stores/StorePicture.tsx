import Image from "next/image";
import type { ReactNode } from "react";

type StorePictureProps = { address: string | undefined; sharper?: string; label?: string; side: number };

export function StorePicture({ address, sharper, label = "", side }: StorePictureProps): ReactNode {
  return address === undefined ? (
    <span className="store-picture" />
  ) : (
    <picture className="store-picture">
      {sharper !== undefined && <source srcSet={`${address} 2x, ${sharper} 3x`} />}
      <Image src={address} alt={label} width={side} height={side} referrerPolicy="no-referrer" unoptimized />
    </picture>
  );
}
