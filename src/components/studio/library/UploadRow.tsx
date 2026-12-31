import { useRef } from "react";
import type { ReactNode } from "react";

import { UploadIcon } from "../../Icons.tsx";
import { PlanFileInput } from "../menu/PlanFileInput.tsx";

type UploadRowProps = { busy: boolean; onFile: (file: File) => void };

export function UploadRow({ busy, onFile }: UploadRowProps): ReactNode {
  const picker = useRef<HTMLInputElement>(null);
  return (
    <>
      <button type="button" className="menu-row" disabled={busy} onClick={() => picker.current?.click()}>
        <UploadIcon />
        <span>
          Upload a floor plan
          <small>
            PDF up to 50 MB, or JPG, PNG, WebP or GIF up to 20 MB. Pictures of the pages are sent to Claude to be read.
          </small>
        </span>
      </button>
      <a className="menu-note" href="/privacy#who-sees-your-plans" target="_blank" rel="noreferrer">
        Who sees your plans
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
      <PlanFileInput ref={picker} onFile={onFile} />
    </>
  );
}
