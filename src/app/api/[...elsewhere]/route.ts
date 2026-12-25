import { adminRoute } from "../../../server/admin.ts";

export const runtime = "nodejs";

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({});
