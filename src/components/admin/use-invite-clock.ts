import { useEffect, useState } from "react";

import type { Invite } from "../../lib/invites.ts";
import { MINUTE } from "./describe-invite.ts";

export function useInviteClock(invites: Invite[], loadedAt: number): number {
  const [now, setNow] = useState(loadedAt);

  useEffect(() => {
    const ends = invites.map(({ expiresAt }) => expiresAt).filter((end) => end > now);
    const nextChange = Math.min(now + MINUTE, ...ends);
    const timer = setTimeout(() => setNow(Date.now()), nextChange - Date.now());
    return () => clearTimeout(timer);
  }, [invites, now]);

  return Math.max(now, loadedAt);
}
