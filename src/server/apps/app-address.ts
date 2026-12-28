import { findSiteAddress } from "../auth-address.ts";
import { findSetting } from "../env.ts";

export const MCP_PATH = "/api/mcp";
const ISSUER_PATH = "/api/auth";
const OWN_COMPUTER = ["localhost", "127.0.0.1"];
const USUAL_PORT = "3000";

export function originFor(headers: Headers): string {
  const site = findSiteAddress();
  return site ? site.origin : `http://${headers.get("host") ?? `localhost:${USUAL_PORT}`}`;
}

export function mcpAddress(headers: Headers): string {
  return `${originFor(headers)}${MCP_PATH}`;
}

export function issuerFor(headers: Headers): string {
  return `${originFor(headers)}${ISSUER_PATH}`;
}

export function resourceDocumentAddress(headers: Headers): string {
  return `${originFor(headers)}/.well-known/oauth-protected-resource${MCP_PATH}`;
}

export function everyMcpAddress(): string[] {
  const site = findSiteAddress();
  const port = findSetting("PORT") ?? USUAL_PORT;
  const origins = site ? [site.origin] : OWN_COMPUTER.map((host) => `http://${host}:${port}`);
  return origins.map((origin) => `${origin}${MCP_PATH}`);
}
