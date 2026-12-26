import Link from "next/link";
import type { ReactNode } from "react";

import { PlainPage } from "../components/PlainPage.tsx";

export default function NotFoundPage(): ReactNode {
  return (
    <PlainPage title="Page not found">
      <p>The link may be old, or the address may have a typo.</p>
      <Link href="/" target="_top" prefetch={false}>
        Go to Floorfable
      </Link>
    </PlainPage>
  );
}
