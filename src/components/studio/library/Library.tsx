import { useRef, useState } from "react";
import type { ReactNode } from "react";

import type { User } from "../../../lib/user.ts";
import { useSession } from "../../account/use-session.ts";
import { FablesList } from "../../fables/FablesList.tsx";
import { ChevronIcon } from "../../Icons.tsx";
import { useIsAwake } from "../../use-is-awake.ts";
import type { HomeParts } from "../home-parts.ts";
import { HomeStatus } from "../menu/HomeStatus.tsx";
import { isFailing } from "../saving/describe-status.ts";
import { useSaveState } from "../saving/use-save-state.ts";
import { titleOf } from "../saving/work.ts";
import { LibraryHead } from "./LibraryHead.tsx";
import { LibraryHeader } from "./LibraryHeader.tsx";
import { NewHome } from "./NewHome.tsx";
import type { Shelf } from "./use-shelf.ts";

type LibraryProps = { user: User; parts: HomeParts; shelf: Shelf; onEnter: () => void };

export function Library({ user, parts, shelf, onEnter }: LibraryProps): ReactNode {
  const { homes, saving, opener } = parts;
  const { wasSignedOut } = useSession();
  const heading = useRef<HTMLHeadingElement>(null);
  const [query, setQuery] = useState("");
  const count = shelf.fables.length;
  return (
    <div id="library" className="library">
      <LibraryHeader user={user} saving={saving} onSignOut={() => homes.cancel()} />
      <LibraryHead heading={heading} count={count} query={query} homes={homes} opener={opener} onSearch={setQuery} />
      <HomeStatus
        parts={parts}
        titles={shelf.titles}
        wasSignedOut={wasSignedOut}
        returnFocusTo={heading}
        onSeeFables={null}
        offersUpload={false}
      />
      <BackToUnsaved homes={homes} saving={saving} onEnter={onEnter} />
      {count === 0 ? (
        <NewHome homes={homes} opener={opener} />
      ) : (
        <FoundFables homes={homes} opener={opener} shelf={shelf} onEnter={onEnter} query={query.trim().toLowerCase()} />
      )}
      <button type="button" className="link" disabled={homes.progress !== null} onClick={() => opener.openSample()}>
        Open the sample house
      </button>
    </div>
  );
}

type FoundFablesProps = Pick<HomeParts, "homes" | "opener"> & Omit<LibraryProps, "user" | "parts"> & { query: string };

function FoundFables({ homes, opener, shelf, onEnter, query }: FoundFablesProps): ReactNode {
  const isAwake = useIsAwake();
  const fables = shelf.fables.filter(({ title }) => title.toLowerCase().includes(query));
  return (
    isAwake && (
      <>
        {fables.length === 0 && <p>No Fable is called that.</p>}
        <FablesList
          saved={{ ...shelf, fables }}
          shownId={shelf.shownId}
          busy={homes.progress !== null}
          onOpen={(id) => (id === shelf.shownId ? onEnter() : opener.open(id))}
        />
      </>
    )
  );
}

function BackToUnsaved({
  homes,
  saving,
  onEnter,
}: Pick<HomeParts, "homes" | "saving"> & Pick<LibraryProps, "onEnter">): ReactNode {
  const isNotSaved = useSaveState(saving.autosave, ({ status }) => isFailing(status));
  return (
    isNotSaved && (
      <button type="button" className="quiet back-to-home" onClick={onEnter}>
        <ChevronIcon />
        Back to {titleOf(homes.home)}
      </button>
    )
  );
}
