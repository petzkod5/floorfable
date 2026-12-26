import type { ReactNode } from "react";

import { describeMoment } from "./dates.ts";

export function Moment({ at }: { at: number }): ReactNode {
  return <time dateTime={new Date(at).toISOString()}>{describeMoment(at)}</time>;
}
