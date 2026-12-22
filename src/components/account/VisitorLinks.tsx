import Link from "next/link";
import type { ReactNode } from "react";

export function VisitorLinks(): ReactNode {
  return (
    <div className="account visitor">
      <Link href="/login">Sign in</Link>
      <Link href="/signup">
        <span className="long">Create account</span>
        <span className="short" aria-hidden="true">
          Sign up
        </span>
      </Link>
    </div>
  );
}
