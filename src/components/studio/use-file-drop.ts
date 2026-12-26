import { useEffect, useEffectEvent, useRef, useState } from "react";
import type { RefObject } from "react";

export type Dragged = "one file" | "several files";
type FileDrop<Target> = { target: RefObject<Target | null>; dragged: Dragged | null };

const FROM_THIS_APP = "application/x-floorfable";

export function useFileDrop<Target extends HTMLElement>(onFiles: (files: File[]) => void): FileDrop<Target> {
  const target = useRef<Target>(null);
  const [dragged, setDragged] = useState<Dragged | null>(null);
  const drop = useEffectEvent(onFiles);

  useEffect(() => {
    const element = target.current;
    const listeners = new AbortController();
    const { signal } = listeners;
    const dragOver = (event: DragEvent): void => {
      const files = filesIn(event);
      if (files) {
        event.preventDefault();
        setDragged(files.count > 1 ? "several files" : "one file");
      } else {
        turnAway(event);
      }
    };
    const leave = ({ relatedTarget }: DragEvent): void => {
      const isStillInside = relatedTarget instanceof Node && element?.contains(relatedTarget);
      if (isStillInside !== true) {
        setDragged(null);
      }
    };
    const letGo = (event: DragEvent): void => {
      setDragged(null);
      const files = filesIn(event);
      if (files) {
        event.preventDefault();
        drop(files.dropped);
      }
    };
    element?.addEventListener("dragstart", markAsOurs, { signal });
    element?.addEventListener("dragover", dragOver, { signal });
    element?.addEventListener("dragleave", leave, { signal });
    element?.addEventListener("drop", letGo, { signal });
    return () => listeners.abort();
  }, []);

  return { target, dragged };
}

function markAsOurs({ dataTransfer }: DragEvent): void {
  dataTransfer?.setData(FROM_THIS_APP, "yes");
}

function filesIn({ dataTransfer }: DragEvent): { count: number; dropped: File[] } | null {
  const isFromOutside = dataTransfer?.types.includes("Files") === true && !dataTransfer.types.includes(FROM_THIS_APP);
  return isFromOutside
    ? { count: [...dataTransfer.items].filter(({ kind }) => kind === "file").length, dropped: [...dataTransfer.files] }
    : null;
}

function turnAway(event: DragEvent): void {
  const { target, dataTransfer } = event;
  const isForField = target instanceof Element && target.closest("input, textarea") !== null;
  if (dataTransfer && !isForField) {
    event.preventDefault();
    dataTransfer.dropEffect = "none";
  }
}
