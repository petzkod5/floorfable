import type { ReactNode } from "react";

import { Moment } from "./Moment.tsx";
import type { LastBackupState } from "./use-last-backup.ts";
import { explainBackup } from "./words.ts";

export function BackupNow({ backup: { reply, loadProblem } }: { backup: LastBackupState }): ReactNode {
  const hasProblem = reply !== null && reply.last?.problem !== null;
  return (
    <div className={hasProblem ? "desk-backup desk-problem" : "desk-backup"}>
      <h2>Last good backup</h2>
      {reply && (
        <p>
          <strong>{reply.last ? <Moment at={reply.last.takenAt} /> : "None"}</strong>
        </p>
      )}
      <p>{reply ? explainBackup(reply.last) : (loadProblem ?? "Loading…")}</p>
    </div>
  );
}
