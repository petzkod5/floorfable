import type { ReactNode, RefObject } from "react";

import { CloseIcon } from "../../Icons.tsx";
import { DesignNote } from "../design/DesignNote.tsx";
import type { HomeParts } from "../home-parts.ts";
import type { Question } from "../saving/use-saving.ts";
import type { Homes } from "../use-homes.ts";
import { CopyUnmadeNote } from "./CopyUnmadeNote.tsx";
import { LeaveNote } from "./LeaveNote.tsx";
import { ProgressNote } from "./ProgressNote.tsx";
import { SampleNote } from "./SampleNote.tsx";
import { SaveNote } from "./SaveNote.tsx";
import { SignedOutNote } from "./SignedOutNote.tsx";
import { WaitingHomes } from "./WaitingHomes.tsx";

type HomeStatusProps = {
  parts: HomeParts;
  titles: string[];
  wasSignedOut: boolean;
  returnFocusTo: RefObject<HTMLElement | null>;
  onSeeFables: (() => void) | null;
  offersUpload: boolean;
};

export function HomeStatus(props: HomeStatusProps): ReactNode {
  const { parts, titles, wasSignedOut, returnFocusTo, onSeeFables, offersUpload } = props;
  const { homes, saving, opener, menu } = parts;
  const { problem, clearProblem } = homes;
  const { offerFloors } = menu;
  const { autosave, question } = saving;
  const { loadNewer, openWaiting, isLoadingNewer } = opener;
  return (
    <div className="home-status">
      <WorkNote homes={homes} question={question} returnFocusTo={returnFocusTo} />
      {wasSignedOut ? (
        <SignedOutNote problem={problem} />
      ) : (
        <>
          <CopyUnmadeNote autosave={autosave} />
          {!question && !isLoadingNewer && (
            <SaveNote autosave={autosave} titles={titles} onLoadNewer={loadNewer} onSeeFables={onSeeFables} />
          )}
          {onSeeFables && <DesignNote />}
          {problem !== null && <ProblemNote problem={problem} onDismiss={clearProblem} />}
          <SampleNote homes={homes} autosave={autosave} isWanted={offersUpload} />
          <WaitingHomes homes={homes} autosave={autosave} onOpen={openWaiting} />
        </>
      )}
      {!menu.isOpen && <FloorsNote homes={homes} onSeeFloors={offerFloors} />}
    </div>
  );
}

type WorkNoteProps = Pick<HomeStatusProps, "returnFocusTo"> & { homes: Homes; question: Question | null };

function WorkNote({ homes, question, returnFocusTo }: WorkNoteProps): ReactNode {
  const { progress, reminders, cancel } = homes;
  return (
    <>
      <p className="sr-only" role="status">
        {progress?.task} {progress?.news}
      </p>
      {question ? (
        <LeaveNote question={question} reminders={reminders} returnFocusTo={returnFocusTo} />
      ) : (
        progress && <ProgressNote key={progress.task} progress={progress} reminders={reminders} onCancel={cancel} />
      )}
    </>
  );
}

function FloorsNote({ homes, onSeeFloors }: { homes: Homes; onSeeFloors: () => void }): ReactNode {
  const { home, building, progress } = homes;
  if (building === null || building.id === home.id || progress !== null) {
    return null;
  }
  const { floors, title } = building;
  return (
    <div className="note">
      <p>
        {floors.length} {floors.length === 1 ? "floor" : "floors"} found in {title}
      </p>
      <button type="button" className="quiet" onClick={onSeeFloors}>
        Choose floors
      </button>
    </div>
  );
}

function ProblemNote({ problem, onDismiss }: { problem: string; onDismiss: () => void }): ReactNode {
  return (
    <div className="note problem">
      <p role="alert">{problem}</p>
      <button type="button" className="quiet dismiss" aria-label="Dismiss this message" onClick={onDismiss}>
        <CloseIcon />
      </button>
    </div>
  );
}
