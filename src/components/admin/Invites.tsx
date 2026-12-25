import { useRef, useState } from "react";
import type { ReactNode } from "react";

import { doInvitesWork } from "../../lib/access-rules.ts";
import type { AccessSettings } from "../../lib/access-rules.ts";
import { loadInvites } from "./admin-api.ts";
import type { InviteEvents } from "./InviteActions.tsx";
import { InviteForm } from "./InviteForm.tsx";
import { InviteNotes } from "./InviteNotes.tsx";
import type { InviteNews } from "./InviteNotes.tsx";
import { InvitesTable } from "./InvitesTable.tsx";
import { useLoaded } from "./use-loaded.ts";

import "./invites.css";

export function Invites({ settings }: { settings: AccessSettings }): ReactNode {
  const { loaded, loadProblem, reload } = useLoaded(loadInvites);
  const [actionProblem, setActionProblem] = useState<string | null>(null);
  const [news, setNews] = useState<InviteNews | null>(null);
  const notes = useRef<HTMLDivElement>(null);

  function showNews(latest: InviteNews | null): void {
    setNews(latest);
    setActionProblem(null);
    if (latest) {
      reload();
    }
  }

  function showProblem(found: string | null): void {
    setActionProblem(found);
    if (found !== null) {
      reload();
    }
  }

  function goToNotes(): void {
    if (!(document.activeElement instanceof HTMLInputElement)) {
      notes.current?.focus();
    }
  }

  const events: InviteEvents = {
    onProblem: showProblem,
    onCancelled: (email) => showNews({ cancelled: email }),
    onSentAgain: (sent) => {
      showNews({ sent });
      goToNotes();
    },
    onRefused: (problem) => {
      setNews(null);
      showProblem(problem);
      goToNotes();
    },
  };

  return (
    <main className="desk-main">
      <header className="desk-head">
        <h1>Invites</h1>
      </header>
      <InviteForm
        doInvitesWork={doInvitesWork(settings)}
        onStart={() => showNews(null)}
        onSent={(sent) => showNews({ sent })}
      />
      <InviteNotes ref={notes} news={news} problem={actionProblem ?? loadProblem} onProblem={showProblem} />
      {loaded && <InvitesTable invites={loaded.data} loadedAt={loaded.loadedAt} events={events} />}
    </main>
  );
}
