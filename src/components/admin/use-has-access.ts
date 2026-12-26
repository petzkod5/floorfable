import { useEffect, useState } from "react";

import { watchSignedIn } from "../account/signed-in-user.ts";
import { watchAccess } from "./access-lost.ts";

export function useHasAccess(adminId: string): boolean {
  const [hasAccess, setHasAccess] = useState(true);

  useEffect(() => {
    const lose = (): void => setHasAccess(false);
    const stopWatchingAccess = watchAccess(lose);
    const stopWatchingSignedIn = watchSignedIn(adminId, (isSignedIn) => {
      if (!isSignedIn) {
        lose();
      }
    });
    return () => {
      stopWatchingAccess();
      stopWatchingSignedIn();
    };
  }, [adminId]);

  return hasAccess;
}
