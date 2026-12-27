import { useEffect, useMemo } from "react";
import type { ReactNode } from "react";

import { SUPPORT } from "../support.ts";
import { crashCode } from "./crash-code.ts";
import { noteCrash } from "./crashed-fables.ts";

export function CrashReport({ error }: { error: unknown }): ReactNode {
  const code = useMemo(() => crashCode(error), [error]);
  useEffect(() => noteCrash(error), [error]);
  const subject = encodeURIComponent(`Problem with Floorfable (${code})`);
  return (
    <p className="crash-report">
      If it happens again, write to <a href={`mailto:${SUPPORT}?subject=${subject}`}>{SUPPORT}</a> and quote this:{" "}
      <code>{code}</code>
    </p>
  );
}
