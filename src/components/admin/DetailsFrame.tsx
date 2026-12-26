import { useEffect, useRef } from "react";
import type { ReactNode, RefObject, SyntheticEvent } from "react";

import { useBorrowedFocus } from "../use-borrowed-focus.ts";
import { useMediaQuery } from "../use-media-query.ts";
import { ChangeLine } from "./ChangeLine.tsx";
import { useCloseOnEscape } from "./use-close-on-escape.ts";
import type { ChangeNote } from "./use-person-change.ts";

import "./person-details.css";

type DetailsFrameProps = {
  titleId: string;
  note: ChangeNote | null;
  whenGone: RefObject<HTMLElement | null>;
  onClose: () => void;
  children: ReactNode;
};

const COVERS_LIST = "(max-width: 820px)";

export function DetailsFrame(props: DetailsFrameProps): ReactNode {
  const Frame = useMediaQuery(COVERS_LIST) ? OverList : BesideList;
  const { titleId, note, whenGone, onClose, children } = props;
  return (
    <Frame titleId={titleId} note={note} whenGone={whenGone} onClose={onClose}>
      {children}
    </Frame>
  );
}

function BesideList({ titleId, whenGone, onClose, children }: DetailsFrameProps): ReactNode {
  const box = useRef<HTMLElement>(null);
  useBorrowedFocus(box, true, whenGone);
  useCloseOnEscape(box, onClose);
  return (
    <aside ref={box} className="desk-details" tabIndex={-1} aria-labelledby={titleId}>
      {children}
    </aside>
  );
}

function OverList({ titleId, note, whenGone, onClose, children }: DetailsFrameProps): ReactNode {
  const box = useRef<HTMLDialogElement>(null);
  useBorrowedFocus(box, true, whenGone);
  useEffect(() => {
    box.current?.showModal();
    box.current?.focus();
  }, []);

  function closeUnlessQuestion({ target, currentTarget }: SyntheticEvent): void {
    if (target === currentTarget) {
      onClose();
    }
  }

  return (
    <dialog ref={box} className="desk-details" tabIndex={-1} aria-labelledby={titleId} onClose={closeUnlessQuestion}>
      <ChangeLine note={note} />
      {children}
    </dialog>
  );
}
