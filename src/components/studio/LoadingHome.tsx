import { useEffect, useState } from "react";
import type { ReactNode } from "react";

const WORDS = "Loading your home";
const PATIENCE_MS = 600;

export function LoadingHome({ isLoading }: { isLoading: boolean }): ReactNode {
  return (
    <div className={isLoading ? "loading-home shown" : "loading-home"}>
      <p aria-hidden="true">{WORDS}</p>
      <p className="very-late">This is taking a while. Reload the page if nothing happens.</p>
      <p className="sr-only" role="status">
        {isLoading && <LateWords />}
      </p>
    </div>
  );
}

function LateWords(): ReactNode {
  const [isLate, setIsLate] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsLate(true), PATIENCE_MS);
    return () => clearTimeout(timer);
  }, []);

  return isLate && WORDS;
}
