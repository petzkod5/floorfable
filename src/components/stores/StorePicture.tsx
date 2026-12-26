import Image from "next/image";
import type { ReactNode } from "react";

type StorePictureProps = { address: string | undefined; label?: string; side: number };

export function StorePicture({ address, label = "", side }: StorePictureProps): ReactNode {
  return address === undefined ? (
    <span className="store-picture" />
  ) : (
    <span className="store-picture">
      <Image src={address} alt={label} width={side} height={side} referrerPolicy="no-referrer" unoptimized />
    </span>
  );
}
