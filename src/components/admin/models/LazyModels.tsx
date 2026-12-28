import dynamic from "next/dynamic";
import type { ReactNode } from "react";

import type { PageProps } from "../sections.ts";

const Models = dynamic(async () => {
  const loaded = await import("./Models.tsx");
  return loaded.Models;
});

export function LazyModels({ change }: PageProps): ReactNode {
  return <Models change={change} />;
}
