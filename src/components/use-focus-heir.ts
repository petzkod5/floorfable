import { useEffect, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

export const MODE_IN_USE = '.tool.with-words[aria-pressed="true"], .leave-walk';

export function useFocusHeir(control: RefObject<HTMLElement | null>, heir: string): void {
  const hadFocus = useRef(false);

  useLayoutEffect(() => {
    const { current } = control;
    return () => {
      hadFocus.current = current?.contains(document.activeElement) === true;
    };
  }, [control]);

  useEffect(
    () => () => {
      if (hadFocus.current) {
        document.querySelector<HTMLElement>(heir)?.focus({ preventScroll: true });
      }
    },
    [heir],
  );
}
