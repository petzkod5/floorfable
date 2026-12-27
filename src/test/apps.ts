import { createHash } from "node:crypto";

import { z } from "zod";

import { POST as callMcp } from "../app/api/mcp/route.ts";
import { consentReplySchema, LOOK, scopesFor } from "../lib/connected-apps.ts";
import { callAuth } from "./accounts.ts";
import { follow } from "./mailbox.ts";
import type { Visitor } from "./people.ts";

export type App = { clientId: string; code: string; token: string; refreshToken: string };
type ToolAnswer = { isRefused: boolean; said: Record<string, unknown> };

const REDIRECT = "http://127.0.0.1:4000/done";
const SCOPES = [LOOK, "fables:change", "offline_access"];
const VERIFIER = "a-verifier-that-is-long-enough-for-every-server";
const MCP = "http://localhost/api/mcp";

const registeredSchema = z.object({ client_id: z.string() });
const tokensSchema = z.object({ access_token: z.string(), refresh_token: z.string() });
const contentSchema = z.object({ text: z.string() });
const resultSchema = z.object({ isError: z.boolean().optional(), content: z.array(contentSchema).min(1) });
const toolReplySchema = z.object({ result: resultSchema });
const toolSchema = z.object({ name: z.string() });
const toolListSchema = z.object({ result: z.object({ tools: z.array(toolSchema) }) });

export async function register(more: object = {}, headers: Record<string, string> = {}): Promise<Response> {
  const app = { client_name: "Helper", redirect_uris: [REDIRECT], token_endpoint_auth_method: "none", ...more };
  return callAuth("/oauth2/register", app, headers);
}

export async function connect({ cookie }: Visitor, mayChange = true): Promise<App> {
  const registered = await register();
  const { client_id: clientId } = registeredSchema.parse(await registered.json());
  const asked = new URLSearchParams({
    client_id: clientId,
    redirect_uri: REDIRECT,
    response_type: "code",
    scope: SCOPES.join(" "),
    state: "some-state",
    code_challenge: createHash("sha256").update(VERIFIER).digest("base64url"),
    code_challenge_method: "S256",
  });
  const page = await follow(`http://localhost/api/auth/oauth2/authorize?${asked.toString()}`, cookie);
  const query = new URL(page.headers.get("location") ?? "", "http://localhost").search.slice(1);
  const consent = { accept: true, scope: scopesFor(SCOPES, mayChange).join(" "), oauth_query: query };
  const agreed = await callAuth("/oauth2/consent", consent, { cookie });
  const { url } = consentReplySchema.parse(await agreed.json());
  const code = new URL(url).searchParams.get("code") ?? "";
  const exchange = { grant_type: "authorization_code", code, redirect_uri: REDIRECT, code_verifier: VERIFIER };
  const answer = await askForTokens({ client_id: clientId, ...exchange });
  const tokens = tokensSchema.parse(await answer.json());
  return { clientId, code, token: tokens.access_token, refreshToken: tokens.refresh_token };
}

export async function refresh({ clientId, refreshToken }: App): Promise<number> {
  const { status } = await askForTokens({
    client_id: clientId,
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });
  return status;
}

export async function send(headers: Record<string, string>, method: string, params: object = {}): Promise<Response> {
  const body = JSON.stringify({ jsonrpc: "2.0", id: 1, method, params });
  const kinds = { "content-type": "application/json", accept: "application/json, text/event-stream" };
  return callMcp(new Request(MCP, { method: "POST", headers: { ...kinds, ...headers }, body }));
}

export async function callTool({ token }: App, name: string, input: object = {}): Promise<ToolAnswer> {
  const answer = await send(bearer(token), "tools/call", { name, arguments: input });
  const { result } = toolReplySchema.parse(await messageIn(answer));
  const said = z.record(z.string(), z.unknown()).parse(JSON.parse(result.content[0]?.text ?? ""));
  return { isRefused: result.isError === true, said };
}

export async function toolsOf({ token }: App): Promise<string[]> {
  const answer = await send(bearer(token), "tools/list");
  return toolListSchema.parse(await messageIn(answer)).result.tools.map(({ name }) => name);
}

export async function knock({ token }: App): Promise<number> {
  const { status } = await send(bearer(token), "tools/list");
  return status;
}

export function bearer(token: string): Record<string, string> {
  return { authorization: `Bearer ${token}` };
}

async function messageIn(answer: Response): Promise<unknown> {
  const text = await answer.text();
  return JSON.parse(/^data: (?<message>.*)$/mu.exec(text)?.groups?.["message"] ?? text);
}

async function askForTokens(fields: Record<string, string>): Promise<Response> {
  return callAuth("/oauth2/token", new URLSearchParams(fields), {
    "content-type": "application/x-www-form-urlencoded",
  });
}
