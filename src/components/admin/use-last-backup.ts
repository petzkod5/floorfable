import type { LastBackupReply } from "../../lib/last-backup.ts";
import { loadLastBackup } from "./admin-api.ts";
import { useLoaded } from "./use-loaded.ts";

export type LastBackupState = { reply: LastBackupReply | null; loadProblem: string | null };

export function useLastBackup(): LastBackupState {
  const { loaded, loadProblem } = useLoaded(loadLastBackup);
  return { reply: loaded?.data ?? null, loadProblem };
}
