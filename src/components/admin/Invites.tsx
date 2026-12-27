import { useRef, useState } from "react";
import type { ReactNode } from "react";

import { loadInvites } from "./admin-api.ts";
import { ChangeLine } from "./ChangeLine.tsx";
import { withoutEnded } from "./invite-news.ts";
import type { InviteEvents } from "./InviteActions.tsx";
import { InviteForm } from "./InviteForm.tsx";
import { InviteNotes } from "./InviteNotes.tsx";
import type { InviteNews } from "./InviteNotes.tsx";
import { InvitesTable } from "./InvitesTable.tsx";
import type { PageProps } from "./sections.ts";
import { TryAgain } from "./TryAgain.tsx";
import { useLoaded } from "./use-loaded.ts";
import { whyInvitesFail } from "./words.ts";

import "./invites.css";

type DatedNews = { news: InviteNews | null; since: number };

export function Invites({ settings, change }: PageProps): ReactNode {
  const { loaded, loadProblem, reload } = useLoaded(loadInvites);
  const [actionProblem, setActionProblem] = useState<string | null>(null);
  const [latestNews, setLatestNews] = useState<DatedNews>({ news: null, since: 0 });
  const hindrance = settings && whyInvitesFail(settings);
  const notes = useRef<HTMLDivElement>(null);
  const shownNews = withoutEnded(latestNews.news, loaded && loaded.loadedAt >= latestNews.since ? loaded.data : null);

  function showNews(latest: InviteNews | null): void {
    setLatestNews({ news: latest, since: Date.now() });
    setActionProblem(null);
    if (latest) {
      void reload();
    }
  }

  function showProblem(found: string | null): void {
    setActionProblem(found);
    if (found !== null) {
      void reload();
    }
  }

  const events: InviteEvents = {
    onProblem: showProblem,
    onCancelled: (email) => {
      showNews({ cancelled: email });
      focusUnlessTyping(notes.current);
    },
    onSentAgain: (sent) => {
      showNews({ sent });
      focusUnlessTyping(notes.current);
    },
    onRefused: (problem) => {
      setLatestNews({ news: null, since: 0 });
      showProblem(problem);
      focusUnlessTyping(notes.current);
    },
  };

  return (
    <main className="desk-main">
      <header className="desk-head">
        <h1>Invites</h1>
      </header>
      <ChangeLine note={change.note} />
      <InviteForm hindrance={hindrance} onStart={() => showNews(null)} onSent={(sent) => showNews({ sent })} />
      <InviteNotes
        ref={notes}
        news={shownNews}
        problem={actionProblem}
        canJoin={hindrance === null}
        onProblem={showProblem}
      />
      {loadProblem !== null && (
        <TryAgain problem={`The invites couldn't be loaded. ${loadProblem}`} heir=".desk-invite-notes" onTry={reload} />
      )}
      {!loaded && loadProblem === null && <p className="desk-empty">Loading…</p>}
      {loaded && <InvitesTable invites={loaded.data} loadedAt={loaded.loadedAt} events={events} />}
    </main>
  );
}

function focusUnlessTyping(box: HTMLElement | null): void {
  if (!(document.activeElement instanceof HTMLInputElement)) {
    box?.focus();
  }
}
