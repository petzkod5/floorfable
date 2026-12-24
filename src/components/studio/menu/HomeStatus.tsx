import Link from "next/link";
import type { ReactNode } from "react";

import { CloseIcon } from "../../Icons.tsx";
import type { Homes } from "../use-homes.ts";
import { ProgressNote } from "./ProgressNote.tsx";

type HomeStatusProps = { homes: Homes; wasSignedOut: boolean; isMenuOpen: boolean; onSeeFloors: () => void };

export function HomeStatus({ homes, wasSignedOut, isMenuOpen, onSeeFloors }: HomeStatusProps): ReactNode {
  const { home, building, progress, problem, cancel, clearProblem } = homes;
  const hasFloorsToChoose = building !== null && building.id !== home.id && progress === null;
  return (
    <div className="home-status">
      <p className="sr-only" role="status">
        {progress?.task}
      </p>
      {progress && <ProgressNote key={progress.task} progress={progress} onCancel={cancel} />}
      {wasSignedOut && <SignedOutNote problem={problem} />}
      {problem !== null && !wasSignedOut && <ProblemNote problem={problem} onDismiss={clearProblem} />}
      {hasFloorsToChoose && !isMenuOpen && (
        <div className="note">
          <p>
            {building.floors.length} floors found in {building.title}
          </p>
          <button type="button" onClick={onSeeFloors}>
            Choose floors
          </button>
        </div>
      )}
    </div>
  );
}

function SignedOutNote({ problem }: { problem: string | null }): ReactNode {
  return (
    <div className="note problem">
      <p role="alert">
        You were signed out. Sign in again to carry on.
        {problem !== null && <small>{problem}</small>}
      </p>
      <Link href="/login">Sign in</Link>
    </div>
  );
}

function ProblemNote({ problem, onDismiss }: { problem: string; onDismiss: () => void }): ReactNode {
  return (
    <div className="note problem">
      <p role="alert">{problem}</p>
      <button type="button" className="dismiss" aria-label="Dismiss this message" onClick={onDismiss}>
        <CloseIcon />
      </button>
    </div>
  );
}
