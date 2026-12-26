import { randomBytes } from "node:crypto";

import { NextResponse } from "next/server";
import type { NextRequest, ProxyConfig } from "next/server";

import { contentPolicy, POLICY_HEADER } from "./server/content-policy.ts";

export const config = {
  matcher: [
    {
      source: "/((?!api/|_next/static/|pdfjs/).*)",
      missing: [
        { type: "header", key: "content-length", value: "[0-9]{5,}" },
        { type: "header", key: "transfer-encoding" },
      ],
    },
  ],
} satisfies ProxyConfig;

export function proxy(request: NextRequest): NextResponse {
  const policy = contentPolicy(`'nonce-${randomBytes(16).toString("base64")}'`);
  const headers = new Headers(request.headers);
  headers.set(POLICY_HEADER, policy);
  return NextResponse.next({ request: { headers }, headers: { [POLICY_HEADER]: policy } });
}
