import Link from "next/link";
import type { ReactNode } from "react";

export function VisitorNote(): ReactNode {
  return (
    <div className="visitor-note">
      <p>
        Reading your own floor plan needs an account. You can also save a floor plan as a Fable, with your settings, and
        come back to it later on any device.
      </p>
      <Link href="/login">Sign in</Link>
      <Link href="/signup">Create an account</Link>
    </div>
  );
}
