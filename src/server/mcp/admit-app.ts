import { APP_SCOPES, LOOK } from "../../lib/connected-apps.ts";
import { resourceDocumentAddress } from "../apps/app-address.ts";
import { findConnection, sessionOf } from "../apps/connections.ts";
import type { Connection } from "../apps/connections.ts";
import { letIn } from "../people.ts";
import { fail, isFromAnotherSite } from "../requests.ts";
import { CALLS_LAST_SECONDS, countCall } from "./count-call.ts";
import type { Caller } from "./tool.ts";

const BEARER = /^Bearer +(?<token>\S+)$/iu;
const WRONG_TOKEN = ', error="invalid_token"';

export async function admitApp(request: Request): Promise<Caller | Response> {
  if (isFromAnotherSite(request)) {
    return fail(403, "Apps can't be used from the page of another site.");
  }
  const { headers } = request;
  const { token = null } = BEARER.exec(headers.get("authorization") ?? "")?.groups ?? {};
  if (token === null) {
    return challenge(headers, "");
  }
  const connection = await findConnection(token);
  return connection ? admitConnection(headers, connection) : challenge(headers, WRONG_TOKEN);
}

async function admitConnection(headers: Headers, connection: Connection): Promise<Caller | Response> {
  const user = await letIn(connection.userId);
  if (typeof user === "string") {
    return challenge(headers, WRONG_TOKEN);
  }
  if (!connection.mayLook) {
    return refuseScope(headers);
  }
  return (await countCall(user.id))
    ? { user: { ...user, sessionId: sessionOf(connection) }, mayChange: connection.mayChange }
    : refuseTooMany();
}

function challenge(headers: Headers, problem: string): Response {
  const refusal = fail(401, "Connect this app to Floorfable first.");
  refusal.headers.set(
    "www-authenticate",
    `Bearer resource_metadata="${resourceDocumentAddress(headers)}", scope="${APP_SCOPES.join(" ")}"${problem}`,
  );
  return refusal;
}

function refuseScope(headers: Headers): Response {
  const refusal = fail(403, "This app isn't allowed to look at your Fables.");
  refusal.headers.set(
    "www-authenticate",
    `Bearer error="insufficient_scope", scope="${LOOK}", resource_metadata="${resourceDocumentAddress(headers)}"`,
  );
  return refusal;
}

function refuseTooMany(): Response {
  const refusal = fail(429, "That's too many calls in a row. Wait a minute, then go on.");
  refusal.headers.set("retry-after", `${CALLS_LAST_SECONDS}`);
  return refusal;
}
