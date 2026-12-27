import { z } from "zod";

export const LOOK = "fables:look";
export const CHANGE = "fables:change";
export const STAY_CONNECTED = "offline_access";
export const APP_SCOPES = [LOOK, CHANGE, STAY_CONNECTED];
export const MAX_APP_NAME = 100;

const UNNAMED_APP = "An app without a name";

export const connectedAppSchema = z.object({
  id: z.string(),
  name: z.string(),
  mayChange: z.boolean(),
  connectedAt: z.number(),
});
export const connectedAppsReplySchema = z.object({ apps: z.array(connectedAppSchema), address: z.url() });
export const consentReplySchema = z.object({ url: z.string() });

export type ConnectedApp = z.infer<typeof connectedAppSchema>;
export type ConnectedAppsReply = z.infer<typeof connectedAppsReplySchema>;

export function nameOfApp(name: string | null): string {
  const shown = (name ?? "")
    .replaceAll(/[\p{C}\s]+/gu, " ")
    .trim()
    .slice(0, MAX_APP_NAME);
  return shown === "" ? UNNAMED_APP : shown;
}

export function scopesFor(asked: string[], mayChange: boolean): string[] {
  return asked.filter((scope) => scope !== CHANGE || mayChange);
}
