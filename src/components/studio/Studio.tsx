"use client";

import type { ReactNode } from "react";

import type { FableSummary } from "../../lib/fable.ts";
import type { User } from "../../lib/user.ts";
import { DesignerArea } from "./design/DesignerArea.tsx";
import { DropArea } from "./DropArea.tsx";
import { Library } from "./library/Library.tsx";
import { HomeCorner } from "./menu/HomeCorner.tsx";
import { StageSection } from "./StageSection.tsx";
import { useStudioHome } from "./use-studio-home.ts";

type StudioProps = { user: User; fables: FableSummary[]; wanted: string | null };

export function Studio({ user, fables, wanted }: StudioProps): ReactNode {
  const ownerId = user.id;
  const { places, parts, shelf, panel, view, onSignedOut } = useStudioHome({ ownerId, fables, wanted });
  const { place, enter, leave } = places;
  const { homes, saving } = parts;
  return (
    <DesignerArea ownerId={ownerId} homes={homes} autosave={saving.autosave} panel={panel} onSignedOut={onSignedOut}>
      <DropArea homes={homes} question={saving.question}>
        {place === "library" ? (
          <Library user={user} parts={parts} shelf={shelf} onEnter={enter} />
        ) : (
          <>
            <HomeCorner parts={parts} shelf={shelf} units={view.units} openPanel={panel.name} onLeave={leave} />
            <StageSection parts={parts} panel={panel} view={view} />
          </>
        )}
      </DropArea>
    </DesignerArea>
  );
}
