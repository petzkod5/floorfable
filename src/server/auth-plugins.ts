import type { BetterAuthOptions } from "better-auth";
import { genericOAuth } from "better-auth/plugins";

import { appSignIn } from "./apps/app-sign-in.ts";
import type { findProviders } from "./providers.ts";

export function authPlugins(providers: ReturnType<typeof findProviders>): NonNullable<BetterAuthOptions["plugins"]> {
  return [genericOAuth({ config: providers.flatMap(({ oidc }) => oidc ?? []) }), appSignIn()];
}
