import type { ReactNode } from "react";

export function SmallLinks(): ReactNode {
  return (
    <nav className="small-links" aria-label="About Floorfable">
      <a href="/licences.txt" target="_blank" rel="noreferrer">
        Licences
      </a>
    </nav>
  );
}
