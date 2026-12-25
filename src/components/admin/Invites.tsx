import { useState } from "react";
import type { ReactNode } from "react";

import { doInvitesWork } from "../../lib/access-rules.ts";
import type { AccessSettings } from "../../lib/access-rules.ts";
import { loadInvites } from "./admin-api.ts";
import { InviteForm } from "./InviteForm.tsx";
import { InvitesTable } from "./InvitesTable.tsx";
import { useLoaded } from "./use-loaded.ts";

import "./invites.css";

export function Invites({ settings }: { settings: AccessSettings }): ReactNode {
  const { loaded, loadProblem, reload } = useLoaded(loadInvites);
  const [copyProblem, setCopyProblem] = useState<string | null>(null);
  const problem = copyProblem ?? loadProblem;

  function showCopyProblem(found: string | null): void {
    setCopyProblem(found);
    if (found !== null) {
      reload();
    }
  }

  return (
    <main className="desk-main">
      <header className="desk-head">
        <h1>Invites</h1>
      </header>
      <InviteForm doInvitesWork={doInvitesWork(settings)} onSent={reload} />
      {problem !== null && (
        <p className="desk-problem" role="alert">
          {problem}
        </p>
      )}
      {loaded && <InvitesTable invites={loaded.data} loadedAt={loaded.loadedAt} onProblem={showCopyProblem} />}
    </main>
  );
}
