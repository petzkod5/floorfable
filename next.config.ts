import type { NextConfig } from "next";

import { contentPolicy, POLICY_HEADER, WEB_ASSEMBLY } from "./src/server/content-policy.ts";
import { findSetting } from "./src/server/env.ts";

const FILE_POLICY = { key: POLICY_HEADER, value: contentPolicy("") };
const PDF_READER_POLICY = { key: POLICY_HEADER, value: contentPolicy(WEB_ASSEMBLY) };
const SECURITY_HEADERS = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const NOT_IN_SEARCH_ENGINES = { key: "X-Robots-Tag", value: "noindex" };
const KEPT_FOR_A_WEEK = { key: "Cache-Control", value: "public, max-age=604800" };

const MISSING_UNTIL_THREE_188 = {
  path: "**/three-gpu-pathtracer/src/webgpu/PathTracerBackend.js",
  description: /GPUTimer/u,
};

const NEVER_ON_THE_EDGE = { path: "**/src/server/**", title: /Edge Runtime/u };

const config: NextConfig = {
  ...(findSetting("NEXT_OUTPUT") === "standalone" && { output: "standalone" }),
  turbopack: {
    ignoreIssue: [MISSING_UNTIL_THREE_188, NEVER_ON_THE_EDGE],
    resolveAlias: { zod: { browser: "./src/components/zod-without-eval.ts" } },
  },
  devIndicators: false,
  logging: { incomingRequests: { ignore: [/^\/invite\//u] } },
  images: { unoptimized: true },
  poweredByHeader: false,
  headers: () => [
    { source: "/:path*", headers: [...SECURITY_HEADERS, NOT_IN_SEARCH_ENGINES] },
    { source: "/((?!api/).*)", headers: [FILE_POLICY] },
    { source: "/pdfjs/:file*", headers: [PDF_READER_POLICY] },
    { source: "/_next/static/public/:version/pdfjs/:file*", headers: [PDF_READER_POLICY] },
    { source: "/sign-in/:file*", headers: [KEPT_FOR_A_WEEK] },
  ],
};

export default config;
