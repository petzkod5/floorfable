import type { ReactNode } from "react";

import { AdminPrototype } from "../../../components/prototypes/admin/AdminPrototype.tsx";
import { toVariant } from "../../../components/prototypes/admin/variants.ts";
import { firstValue } from "../../../lib/redirect.ts";
import type { SearchParam } from "../../../lib/redirect.ts";

import "../../(studio)/dock-panel.css";
import "../../(studio)/home-menu.css";

type PageProps = { searchParams: Promise<Record<string, SearchParam>> };

export default async function AdminPrototypePage({ searchParams }: PageProps): Promise<ReactNode> {
  const { variant } = await searchParams;
  return <AdminPrototype variant={toVariant(firstValue(variant))} />;
}
