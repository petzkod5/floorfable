import Link from "next/link";
import { useEffect } from "react";
import type { ReactNode } from "react";

import { FocusedHeading } from "../account/FocusedHeading.tsx";

export function AccessLost(): ReactNode {
  useEffect(forgetWhatThePageCameWith, []);
  return (
    <main className="desk-closed">
      <FocusedHeading>You can&apos;t use Admin any more</FocusedHeading>
      <p>You&apos;re signed out or no longer an admin.</p>
      <Link href="/" target="_top" prefetch={false}>
        Go to Floorfable
      </Link>
    </main>
  );
}

function forgetWhatThePageCameWith(): void {
  for (const script of document.querySelectorAll("script:not([src])")) {
    script.remove();
  }
}
