import type { ReactNode } from "react";

import type { FableOpener } from "../use-fable-opener.ts";
import type { Homes } from "../use-homes.ts";
import { StartRow } from "./StartRow.tsx";
import { UploadRow } from "./UploadRow.tsx";

type NewHomeProps = { homes: Homes; opener: FableOpener; onChosen?: () => void };

export function NewHome({ homes: { progress, upload }, opener, onChosen }: NewHomeProps): ReactNode {
  const isBusy = progress !== null;
  const then = (start: () => void) => (): void => {
    start();
    onChosen?.();
  };
  return (
    <div className="new-home">
      <UploadRow busy={isBusy} onFile={(file) => then(() => upload([file]))()} />
      <StartRow
        busy={isBusy}
        onDraw={then(() => opener.startFromScratch())}
        onAsk={then(() => opener.startWithAssistant())}
      />
    </div>
  );
}
