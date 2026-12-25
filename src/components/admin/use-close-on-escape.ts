import { useEffect } from "react";
import type { RefObject } from "react";

export function useCloseOnEscape(box: RefObject<HTMLElement | null>, onClose: () => void): void {
  useEffect(() => {
    const { current } = box;
    function closeOnEscape({ key, target }: KeyboardEvent): void {
      const isAnsweringQuestion = target instanceof Element && target.closest("dialog") !== null;
      if (key === "Escape" && !isAnsweringQuestion) {
        onClose();
      }
    }
    current?.addEventListener("keydown", closeOnEscape);
    return () => current?.removeEventListener("keydown", closeOnEscape);
  }, [box, onClose]);
}
