import type { ReactNode } from "react";

import { useIsAwake } from "../use-is-awake.ts";
import { describeWaiting, ONE_AT_A_TIME } from "./describe-waiting.ts";
import type { Question } from "./saving/use-saving.ts";
import { useFileDrop } from "./use-file-drop.ts";
import type { Homes } from "./use-homes.ts";

type DropAreaProps = {
  homes: Homes;
  question: Question | null;
  children: ReactNode;
};

export function DropArea({ homes, question, children }: DropAreaProps): ReactNode {
  const { progress, upload } = homes;
  const isAwake = useIsAwake();
  const { target, dragged } = useFileDrop<HTMLElement>(upload);
  const invitation = dragged === "one file" ? "Drop the floor plan to upload it" : ONE_AT_A_TIME;
  return (
    <main ref={target} className="studio" inert={!isAwake}>
      {children}
      {dragged && (
        <div className="drop">
          <p>
            {progress ? describeWaiting(question) : invitation}
            {progress && <small>{progress.task}</small>}
          </p>
        </div>
      )}
    </main>
  );
}
