import { findHealth } from "../../../server/health/health.ts";

export async function GET(): Promise<Response> {
  const health = await findHealth();
  return Response.json(health, {
    status: health.status === "ok" ? 200 : 503,
    headers: { "cache-control": "no-store" },
  });
}
