import { useState } from "react";
import type { ReactNode } from "react";

import { doInvitesWork } from "../../lib/access-rules.ts";
import type { AccessSettings } from "../../lib/access-rules.ts";
import { InviteForm } from "./InviteForm.tsx";
import { InvitesTable } from "./InvitesTable.tsx";
import { useInvites } from "./use-invites.ts";

import "./invites.css";

export function Invites({ settings }: { settings: AccessSettings }): ReactNode {
  const { loaded, loadProblem, reload } = useInvites();
  const [copyProblem, setCopyProblem] = useState<string | null>(null);
  const problem = copyProblem ?? loadProblem;

  function showCopyProblem(found: string | null): void {
    setCopyProblem(found);
    if (found !== null) {
      reload();
    }
  }

  return (
    <>
      <header className="desk-head">
        <h1>Invites</h1>
      </header>
      <InviteForm doInvitesWork={doInvitesWork(settings)} onSent={reload} />
      {problem !== null && (
        <p className="desk-problem" role="alert">
          {problem}
        </p>
      )}
      {loaded && <InvitesTable invites={loaded.invites} loadedAt={loaded.loadedAt} onProblem={showCopyProblem} />}
    </>
  );
}
