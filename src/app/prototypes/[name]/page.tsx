import { notFound } from "next/navigation";
import type { ReactNode } from "react";

import { LazyPrototype } from "../../../components/prototypes/LazyPrototype.tsx";
import { PROTOTYPES } from "../../../components/prototypes/shared/prototype-list.ts";
import { Switcher } from "../../../components/prototypes/shared/Switcher.tsx";

export default async function PrototypePage({ params }: PageProps<"/prototypes/[name]">): Promise<ReactNode> {
  const { name } = await params;
  const shown = PROTOTYPES.find((prototype) => prototype.name === name);
  if (!shown) {
    notFound();
  }
  return (
    <>
      <Switcher shown={shown.name} />
      <LazyPrototype name={shown.name} />
    </>
  );
}
