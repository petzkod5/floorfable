import { withNext } from "../../../lib/redirect.ts";
import { rememberAsking } from "../../../server/apps/asking-cookie.ts";

export const runtime = "nodejs";

export function GET(request: Request): Response {
  const cookie = rememberAsking(new URL(request.url).searchParams);
  const headers = new Headers({ "cache-control": "no-store" });
  headers.set("location", cookie === null ? "/connect?error=too_long" : withNext("/login", "/connect/go"));
  if (cookie !== null) {
    headers.set("set-cookie", cookie);
  }
  return new Response(null, { status: 303, headers });
}
