import { setTimeout as pause } from "node:timers/promises";

import { auth } from "../../../../server/auth.ts";

export const runtime = "nodejs";

const FORGOT_PASSWORD = "/api/auth/request-password-reset";
const SAME_FOR_EVERYONE_MS = 500;
const MAX_PATH = 100;

export async function GET(request: Request): Promise<Response> {
  return answer(request);
}

export async function POST(request: Request): Promise<Response> {
  const { pathname } = new URL(request.url);
  const [response] = await Promise.all([answer(request), pathname === FORGOT_PASSWORD && pause(SAME_FOR_EVERYONE_MS)]);
  return response;
}

async function answer(request: Request): Promise<Response> {
  if (new URL(request.url).pathname.length > MAX_PATH) {
    return new Response(null, { status: 404 });
  }
  const { handler } = await auth();
  return handler(request);
}
