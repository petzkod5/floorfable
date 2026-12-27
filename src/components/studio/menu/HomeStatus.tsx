import type { ReactNode, RefObject } from "react";

import { CloseIcon } from "../../Icons.tsx";
import { DesignNote } from "../design/DesignNote.tsx";
import type { Saving } from "../saving/use-saving.ts";
import type { FableOpener } from "../use-fable-opener.ts";
import type { Homes } from "../use-homes.ts";
import { CopyUnmadeNote } from "./CopyUnmadeNote.tsx";
import { LeaveNote } from "./LeaveNote.tsx";
import { ProgressNote } from "./ProgressNote.tsx";
import { SampleNote } from "./SampleNote.tsx";
import { SaveNote } from "./SaveNote.tsx";
import { SignedOutNote } from "./SignedOutNote.tsx";
import type { HomeMenuControl } from "./use-home-menu.ts";
import { WaitingHomes } from "./WaitingHomes.tsx";

type HomeStatusProps = {
  homes: Homes;
  saving: Saving;
  opener: FableOpener;
  menu: HomeMenuControl;
  titles: string[];
  wasSignedOut: boolean;
  homeButton: RefObject<HTMLElement | null>;
  offersUpload: boolean;
};

export function HomeStatus(props: HomeStatusProps): ReactNode {
  const { homes, saving, opener, menu, titles, wasSignedOut, homeButton, offersUpload } = props;
  const { progress, problem, reminders, cancel, clearProblem } = homes;
  const { autosave, question } = saving;
  const { offerFloors, offerFables } = menu;
  const { loadNewer, openWaiting, isLoadingNewer } = opener;
  return (
    <div className="home-status">
      <p className="sr-only" role="status">
        {progress?.task} {progress?.news}
      </p>
      {question ? (
        <LeaveNote question={question} reminders={reminders} homeButton={homeButton} />
      ) : (
        progress && <ProgressNote key={progress.task} progress={progress} reminders={reminders} onCancel={cancel} />
      )}
      {wasSignedOut ? (
        <SignedOutNote problem={problem} />
      ) : (
        <>
          <CopyUnmadeNote autosave={autosave} />
          {!question && !isLoadingNewer && (
            <SaveNote autosave={autosave} titles={titles} onLoadNewer={loadNewer} onSeeFables={offerFables} />
          )}
          <DesignNote />
          {problem !== null && <ProblemNote problem={problem} onDismiss={clearProblem} />}
          <SampleNote
            homes={homes}
            autosave={autosave}
            isWanted={offersUpload}
            hasFables={titles.length > 0}
            onSeeFables={offerFables}
          />
          <WaitingHomes homes={homes} autosave={autosave} onOpen={openWaiting} />
        </>
      )}
      {!menu.isOpen && <FloorsNote homes={homes} onSeeFloors={offerFloors} />}
    </div>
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
