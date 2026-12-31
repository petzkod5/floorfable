import { z } from "zod";

import { adminRoute } from "../../../../../server/admin.ts";
import { changeAsked, setMark } from "../../../../../server/managed-people.ts";

const wantedSchema = z.object({ id: z.string(), isBlocked: z.boolean() });
const change = changeAsked(wantedSchema, ({ isBlocked }) => setMark("isBlocked", isBlocked));

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ PUT: change });
