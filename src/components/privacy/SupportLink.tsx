import type { ReactNode } from "react";

import { SUPPORT } from "../support.ts";

export function SupportLink(): ReactNode {
  return <a href={`mailto:${SUPPORT}`}>{SUPPORT}</a>;
}
