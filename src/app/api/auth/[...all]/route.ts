import { explainAuthFailure } from "../../../../lib/auth-messages.ts";
import { finishAppAnswer } from "../../../../server/apps/finish-app-answer.ts";
import { isInUse } from "../../../../server/auth-guards.ts";
import { auth } from "../../../../server/auth.ts";
import { readCapped } from "../../../../server/capped-body.ts";
import { fail } from "../../../../server/requests.ts";
import { hideWorkTime } from "../../../../server/same-time.ts";

export const runtime = "nodejs";

const TELLS_NOTHING = new Set(["/api/auth/request-password-reset", "/api/auth/sign-up/email"]);
const MAX_BYTES = 8 * 1024;
const ENCODED_NULL = "%00";

export async function GET(request: Request): Promise<Response> {
  return answer(request);
}

export async function POST(request: Request): Promise<Response> {
  const refusal = fail(413, explainAuthFailure({ status: 413 }));
  const body = await readCapped(request, { maxBytes: MAX_BYTES, refusal }, async (capped) => capped.arrayBuffer());
  if (body instanceof Response) {
    return body;
  }
  const arrived = new Request(request.url, { method: "POST", headers: request.headers, body, signal: request.signal });
  const { pathname } = new URL(request.url);
  return TELLS_NOTHING.has(pathname) ? hideWorkTime(async () => answer(arrived)) : answer(arrived);
}

async function answer(request: Request): Promise<Response> {
  const { pathname, href } = new URL(request.url);
  if (!isInUse(pathname) || href.includes(ENCODED_NULL)) {
    return new Response(null, { status: 404 });
  }
  const { handler } = await auth();
  return finishAppAnswer(pathname, await handler(request));
}
