import { useEffect, useState } from "react";
import type { ReactNode } from "react";

const TYPING_PAUSE_MS = 700;

export function FoundCount({ query, amount }: { query: string; amount: number }): ReactNode {
  const [announced, setAnnounced] = useState("");
  const words = query === "" ? "" : `${describeAmount(amount)} for “${query}”`;

  useEffect(() => {
    const timer = setTimeout(() => setAnnounced(words), TYPING_PAUSE_MS);
    return () => clearTimeout(timer);
  }, [words]);

  return (
    <p className="sr-only" role="status">
      {announced}
    </p>
  );
}

function describeAmount(amount: number): string {
  if (amount === 0) {
    return "Nothing found";
  }
  return amount === 1 ? "1 piece found" : `${amount} pieces found`;
}
