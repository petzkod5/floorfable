import type { ReactNode } from "react";

import { StudioFrame } from "../../components/studio/StudioFrame.tsx";
import { listFables } from "../../server/fables.ts";
import { requireSignedIn } from "../../server/signed-in-user.ts";

export default async function StudioPage(): Promise<ReactNode> {
  const user = await requireSignedIn("/");
  return <StudioFrame user={user} fables={await listFables(user.id)} />;
}
