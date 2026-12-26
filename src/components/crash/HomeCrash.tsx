import type { ErrorInfo } from "next/error";
import type { ReactNode } from "react";

import { CrashReport } from "./CrashReport.tsx";

type HomeCrashProps = { onTryAgain: () => void };

export function HomeCrash({ onTryAgain }: HomeCrashProps, { error, reset }: ErrorInfo): ReactNode {
  function tryAgain(): void {
    onTryAgain();
    reset();
  }

  return (
    <div className="plain-page">
      <div role="alert">
        <h2>This home can&apos;t be shown</h2>
        <p>Your saved Fables are safe. Try again, or open another one from the menu at the top.</p>
      </div>
      <button type="button" onClick={tryAgain}>
        Try again
      </button>
      <CrashReport error={error} />
    </div>
  );
}
