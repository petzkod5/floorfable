import { useRef } from "react";
import type { ReactNode } from "react";

import { useFocusHeir } from "../use-focus-heir.ts";
import { describeNumber } from "./describe-number.ts";

type MorePeopleProps = { shown: number; all: number; firstNew: number; onMore: () => void };

export function MorePeople({ shown, all, firstNew, onMore }: MorePeopleProps): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  useFocusHeir(button, `.desk-people tbody tr:nth-child(${firstNew}) button`);
  return (
    <footer className="people-more">
      <p>
        Showing {describeNumber(shown)} of {describeNumber(all)}.
      </p>
      <button ref={button} type="button" className="desk-action" onClick={onMore}>
        Show more
      </button>
    </footer>
  );
}
