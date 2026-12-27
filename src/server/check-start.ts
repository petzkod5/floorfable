import { checkSettings } from "./check-settings.ts";
import { isProduction } from "./env.ts";
import { stopIfRefused, stopUnlessMigrated } from "./stop-if-refused.ts";

export async function stopUnlessReady(): Promise<void> {
  if (isProduction()) {
    await stopIfRefused("Floorfable can't start with these settings:", checkSettings);
  }
  await stopUnlessMigrated();
}
