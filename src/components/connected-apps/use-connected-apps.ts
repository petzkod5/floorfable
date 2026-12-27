import { useEffect, useState } from "react";

import { connectedAppsReplySchema } from "../../lib/connected-apps.ts";
import type { ConnectedAppsReply } from "../../lib/connected-apps.ts";
import { AppError } from "../app-error.ts";
import { request } from "../request.ts";
import { SignedOutError } from "../signed-out-error.ts";

type Listed = { reply: ConnectedAppsReply | null; problem: string | null };
type Connected = Listed & { isWorking: boolean; disconnect: (id: string) => void };

const LIST = "/api/connected-apps";

export function useConnectedApps(): Connected {
  const [listed, setListed] = useState<Listed>({ reply: null, problem: null });
  const [isWorking, setIsWorking] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    async function load(): Promise<void> {
      const latest = await loadApps();
      if (!controller.signal.aborted) {
        setListed(latest);
      }
    }
    void load();
    return () => controller.abort();
  }, []);

  async function disconnect(id: string): Promise<void> {
    setIsWorking(true);
    const problem = await sendDisconnect(id);
    const latest = await loadApps();
    setListed({ ...latest, problem: problem ?? latest.problem });
    setIsWorking(false);
  }

  return {
    ...listed,
    isWorking,
    disconnect: (id) => {
      void disconnect(id);
    },
  };
}

async function loadApps(): Promise<Listed> {
  try {
    return { reply: connectedAppsReplySchema.parse(await request(LIST, {})), problem: null };
  } catch (error) {
    return { reply: null, problem: error instanceof SignedOutError ? null : explain(error) };
  }
}

async function sendDisconnect(id: string): Promise<string | null> {
  try {
    await request(`${LIST}/${id}`, { method: "DELETE" });
    return null;
  } catch (error) {
    return explain(error);
  }
}

function explain(error: unknown): string {
  if (error instanceof AppError) {
    return error.message;
  }
  console.error(error);
  return "Your connected apps couldn't be loaded. Open the settings again to retry.";
}
