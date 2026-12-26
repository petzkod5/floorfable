import type { ReactNode } from "react";

import { PlainPage } from "../PlainPage.tsx";
import { CrashReport } from "./CrashReport.tsx";

export function CrashPage({ error }: { error: unknown }): ReactNode {
  return (
    <PlainPage title="Something went wrong">
      <p role="alert">Your saved Fables are safe. Changes that weren&apos;t saved yet may be lost.</p>
      <button type="button" onClick={() => location.reload()}>
        Reload the page
      </button>
      <CrashReport error={error} />
    </PlainPage>
  );
}
