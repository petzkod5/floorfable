import type { ReactNode } from "react";

import type { UsageReply } from "../../../lib/usage.ts";
import { UsageSection } from "./UsageSection.tsx";

const MEGABYTE = 1024 * 1024;
const LEAST = 0.1;

const sizeFormat = new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 });

export function StoredPictures({ storedBytes }: Pick<UsageReply, "storedBytes">): ReactNode {
  return (
    <UsageSection title="Stored pictures">
      <p>
        Right now, of all accounts and whatever you choose above: <strong>{describeSize(storedBytes)}</strong>
      </p>
    </UsageSection>
  );
}

function describeSize(bytes: number): string {
  const megabytes = bytes / MEGABYTE;
  return bytes > 0 && megabytes < LEAST ? "less than 0.1 MB" : `${sizeFormat.format(megabytes)} MB`;
}
