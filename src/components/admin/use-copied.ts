import { useEffect, useState } from "react";

const COPIED = "copied";
const SHOWN_MS = 3000;
const clipboard = new EventTarget();

type Copied = { isCopied: boolean; noteCopied: () => void; forget: () => void };

export function useCopied(): Copied {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    if (!isCopied) {
      return;
    }
    const controller = new AbortController();
    const forget = (): void => setIsCopied(false);
    clipboard.addEventListener(COPIED, forget, { signal: controller.signal });
    const timer = setTimeout(forget, SHOWN_MS);
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [isCopied]);

  return {
    isCopied,
    noteCopied: () => {
      clipboard.dispatchEvent(new Event(COPIED));
      setIsCopied(true);
    },
    forget: () => setIsCopied(false),
  };
}
