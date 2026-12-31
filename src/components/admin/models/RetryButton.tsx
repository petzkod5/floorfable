import { useRef } from "react";
import type { ReactNode } from "react";

import { useFocusHeir } from "../../use-focus-heir.ts";

type RetryButtonProps = { title: string; isWorking: boolean; onRetry: () => void };

export function RetryButton({ title, isWorking, onRetry }: RetryButtonProps): ReactNode {
  const button = useRef<HTMLButtonElement>(null);
  useFocusHeir(button, ".desk-done");
  return (
    <button ref={button} type="button" className="quiet desk-action" aria-disabled={isWorking} onClick={onRetry}>
      <span>
        Try again<span className="sr-only"> with {title}</span>
      </span>
    </button>
  );
}
