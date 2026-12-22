import type { ReactNode } from "react";

import { Studio } from "../../components/studio/Studio.tsx";
import { requireSignedIn } from "../../server/signed-in-user.ts";

export default async function StudioPage(): Promise<ReactNode> {
  return <Studio user={await requireSignedIn("/")} />;
}
