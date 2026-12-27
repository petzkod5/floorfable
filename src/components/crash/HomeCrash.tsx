import type { ErrorInfo } from "next/error";
import type { ReactNode } from "react";

import { isMissingFile, RELOAD_FOR_FILES } from "../missing-files.ts";
import { forgiveShownFable } from "./crashed-fables.ts";
import { CrashReport } from "./CrashReport.tsx";

type HomeCrashProps = { onTryAgain: () => void };

export function HomeCrash({ onTryAgain }: HomeCrashProps, { error, reset }: ErrorInfo): ReactNode {
  if (isMissingFile(error)) {
    return (
      <div className="plain-page">
        <div role="alert">
          <h2>Reload the page</h2>
          <p>{RELOAD_FOR_FILES} Your saved Fables are safe.</p>
        </div>
        <button type="button" onClick={() => location.reload()}>
          Reload the page
        </button>
      </div>
    );
  }

  function tryAgain(): void {
    forgiveShownFable();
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
