import { useCallback, useEffect, useState } from "react";

import type { Invite } from "../../lib/invites.ts";
import { loadInvites } from "./admin-api.ts";
import { explainProblem } from "./explain-problem.ts";

type LoadedInvites = { invites: Invite[]; loadedAt: number };
type SavedInvites = { loaded: LoadedInvites | null; loadProblem: string | null; reload: () => void };

export function useInvites(): SavedInvites {
  const [loaded, setLoaded] = useState<LoadedInvites | null>(null);
  const [loadProblem, setLoadProblem] = useState<string | null>(null);

  const reload = useCallback(() => {
    async function load(): Promise<void> {
      try {
        setLoaded({ invites: await loadInvites(), loadedAt: Date.now() });
        setLoadProblem(null);
      } catch (error) {
        setLoadProblem(explainProblem(error));
      }
    }
    void load();
  }, []);

  useEffect(() => {
    reload();
    window.addEventListener("focus", reload);
    return () => window.removeEventListener("focus", reload);
  }, [reload]);

  return { loaded, loadProblem, reload };
}
