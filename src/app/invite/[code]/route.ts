import { cookieForInvite } from "../../../server/invite-link.ts";

export const runtime = "nodejs";

type Visit = { params: Promise<{ code: string }> };

export async function GET(_request: Request, { params }: Visit): Promise<Response> {
  const { code } = await params;
  return new Response(null, {
    status: 303,
    headers: {
      location: "/signup",
      "cache-control": "no-store",
      "set-cookie": await cookieForInvite(code),
    },
  });
}
