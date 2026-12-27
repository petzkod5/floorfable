import { verifyOAuthQueryParams } from "@better-auth/oauth-provider";

import { CHANGE, nameOfApp } from "../../lib/connected-apps.ts";
import { auth } from "../auth.ts";
import { currentDatabase } from "../current-database.ts";

export type AskingApp = { name: string; returnsTo: string; scopes: string[]; asksToChange: boolean };

const OWN_COMPUTER = new Set(["localhost", "127.0.0.1", "[::1]"]);

export async function findAskingApp(signedQuery: string): Promise<AskingApp | null> {
  const { $context } = await auth();
  const { secret } = await $context;
  if (!(await verifyOAuthQueryParams(signedQuery, secret))) {
    return null;
  }
  const asked = new URLSearchParams(signedQuery);
  const client = await currentDatabase()
    .selectFrom("oauth_clients")
    .select("name")
    .where("clientId", "=", asked.get("client_id") ?? "")
    .executeTakeFirst();
  const returnsTo = describeReturn(asked.get("redirect_uri") ?? "");
  if (!client || returnsTo === null) {
    return null;
  }
  const scopes = (asked.get("scope") ?? "").split(" ").filter((scope) => scope !== "");
  return { name: nameOfApp(client.name), returnsTo, scopes, asksToChange: scopes.includes(CHANGE) };
}

function describeReturn(address: string): string | null {
  const url = URL.parse(address);
  if (!url) {
    return null;
  }
  if (OWN_COMPUTER.has(url.hostname)) {
    return "a program on this computer";
  }
  return url.protocol === "https:" ? url.host : `the app that opens ${url.protocol}// links`;
}
