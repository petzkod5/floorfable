import type { ReactNode } from "react";

export function VisitorNote(): ReactNode {
  return (
    <div className="visitor-note">
      <p>Your home is still here. Sign in again in a new tab, then come back, and it&apos;s saved as before.</p>
      <a href="/login" target="_blank" rel="noreferrer">
        Sign in
      </a>
    </div>
  );
}
