import type { ReactNode } from "react";

import { StudioFrame } from "../../components/studio/StudioFrame.tsx";
import type { SearchParam } from "../../lib/redirect.ts";
import { addressOfFable, fableInAddress, LIBRARY } from "../../lib/studio-address.ts";
import { listFables } from "../../server/fables.ts";
import { requireSignedIn } from "../../server/signed-in-user.ts";

type StudioPageProps = { searchParams: Promise<Record<string, SearchParam>> };

export default async function StudioPage({ searchParams }: StudioPageProps): Promise<ReactNode> {
  const { fable: asked } = await searchParams;
  const id = fableInAddress(asked);
  const user = await requireSignedIn(id === null ? LIBRARY : addressOfFable(id));
  const fables = await listFables(user.id);
  const wanted = fables.some((fable) => fable.id === id) ? id : null;
  return <StudioFrame user={user} fables={fables} wanted={wanted} />;
}
