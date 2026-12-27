import { z } from "zod";

import { adminRoute } from "../../../../../server/admin.ts";
import { changeAsked, setMark } from "../../../../../server/managed-people.ts";

const wantedSchema = z.object({ id: z.string(), isException: z.boolean() });
const change = changeAsked(wantedSchema, ({ isException }) => setMark("isException", isException));

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ PUT: change });
