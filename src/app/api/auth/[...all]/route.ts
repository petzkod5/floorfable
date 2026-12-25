import { setTimeout as pause } from "node:timers/promises";

import { auth } from "../../../../server/auth.ts";

export const runtime = "nodejs";

const FORGOT_PASSWORD = "/api/auth/request-password-reset";
const SAME_FOR_EVERYONE_MS = 500;

export async function GET(request: Request): Promise<Response> {
  const { handler } = await auth();
  return handler(request);
}

export async function POST(request: Request): Promise<Response> {
  const { handler } = await auth();
  const { pathname } = new URL(request.url);
  const [response] = await Promise.all([handler(request), pathname === FORGOT_PASSWORD && pause(SAME_FOR_EVERYONE_MS)]);
  return response;
}
