import type { ReactNode } from "react";

import type { UsageReply } from "../../../lib/usage.ts";
import { UsageSection } from "./UsageSection.tsx";

const MEGABYTE = 1024 * 1024;
const LEAST = 0.1;

const sizeFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

export function StoredPictures({ storedBytes: { shown, leftOut } }: Pick<UsageReply, "storedBytes">): ReactNode {
  return (
    <UsageSection title="Stored pictures">
      <p>
        Right now, whatever period you choose: <strong>{describeSize(shown)}</strong>
        {leftOut > 0 && `, and ${describeSize(leftOut)} of accounts that are left out`}
      </p>
    </UsageSection>
  );
}

function describeSize(bytes: number): string {
  const megabytes = bytes / MEGABYTE;
  return bytes > 0 && megabytes < LEAST ? "less than 0.1 MB" : `${sizeFormat.format(megabytes)} MB`;
}
