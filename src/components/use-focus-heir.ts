import { useEffect, useLayoutEffect, useRef } from "react";
import type { RefObject } from "react";

export function useFocusHeir(control: RefObject<HTMLElement | null>, heir: string): void {
  const hadFocus = useRef(false);

  useLayoutEffect(() => {
    const { current } = control;
    return () => {
      hadFocus.current = current !== null && current === document.activeElement;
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
