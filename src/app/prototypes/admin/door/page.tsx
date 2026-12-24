import type { ReactNode } from "react";

import { FrontDoor } from "../../../../components/prototypes/admin/door/FrontDoor.tsx";
import { toVariant } from "../../../../components/prototypes/admin/variants.ts";
import { firstValue } from "../../../../lib/redirect.ts";
import type { SearchParam } from "../../../../lib/redirect.ts";

import "../../../(account)/account.css";
import "../../../(account)/room.css";

type PageProps = { searchParams: Promise<Record<string, SearchParam>> };

export default async function FrontDoorPage({ searchParams }: PageProps): Promise<ReactNode> {
  const { variant } = await searchParams;
  return <FrontDoor variant={toVariant(firstValue(variant))} />;
}
