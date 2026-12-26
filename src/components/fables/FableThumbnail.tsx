import Image from "next/image";
import { useState } from "react";
import type { ReactNode } from "react";

import type { FableSummary } from "../../lib/fable.ts";
import { PlanIcon } from "../Icons.tsx";

export function FableThumbnail({ fable }: { fable: FableSummary }): ReactNode {
  const address = thumbnailOf(fable);
  const [missing, setMissing] = useState<string | null>(null);
  return (
    <span className="thumbnail">
      {missing === address ? (
        <PlanIcon />
      ) : (
        <Image src={address} alt="" width={64} height={48} unoptimized onError={() => setMissing(address)} />
      )}
    </span>
  );
}

function thumbnailOf({ id, updatedAt }: FableSummary): string {
  return `/api/fables/${id}/thumbnail?saved=${updatedAt}`;
}
