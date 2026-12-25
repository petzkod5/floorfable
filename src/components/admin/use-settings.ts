import { useCallback, useEffect, useRef, useState } from "react";

import type { AccessSettings } from "../../lib/access-rules.ts";
import { AppError } from "../app-error.ts";
import { loadSettings } from "./admin-api.ts";

type Settings = {
  settings: AccessSettings;
  changeSettings: (settings: AccessSettings) => void;
  refreshSettings: () => void;
};

export function useSettings(saved: AccessSettings): Settings {
  const [settings, setSettings] = useState(saved);
  const newest = useRef(0);

  const changeSettings = useCallback((changed: AccessSettings) => {
    newest.current += 1;
    setSettings(changed);
  }, []);

  const refreshSettings = useCallback(() => {
    newest.current += 1;
    const turn = newest.current;
    async function refresh(): Promise<void> {
      try {
        const latest = await loadSettings();
        if (turn === newest.current) {
          setSettings(latest);
        }
      } catch (error) {
        if (!(error instanceof AppError)) {
          console.error(error);
        }
      }
    }
    void refresh();
  }, []);

  useEffect(() => {
    window.addEventListener("focus", refreshSettings);
    return () => window.removeEventListener("focus", refreshSettings);
  }, [refreshSettings]);

  return { settings, changeSettings, refreshSettings };
}
