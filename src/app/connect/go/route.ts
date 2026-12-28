import { findAsking, forgetAsking } from "../../../server/apps/asking-cookie.ts";

export const runtime = "nodejs";

export function GET({ headers }: Request): Response {
  const asking = findAsking(headers);
  return new Response(null, {
    status: 303,
    headers: {
      location: asking ? `/api/auth/oauth2/authorize?${asking.toString()}` : "/connect?error=forgotten",
      "cache-control": "no-store",
      "set-cookie": forgetAsking(),
    },
  });
}
