import type { ReactNode } from "react";

import { LogoMark } from "./Icons.tsx";

type PlainPageProps = { title: string; children: ReactNode };

export function PlainPage({ title, children }: PlainPageProps): ReactNode {
  return (
    <main className="plain-page">
      <title>{`${title} · Floorfable`}</title>
      <p className="plain-brand">
        <LogoMark size={28} /> Floorfable
      </p>
      <h1>{title}</h1>
      {children}
    </main>
  );
}
