import { z } from "zod";

import { adminRoute } from "../../../../../server/admin.ts";
import { changeAsked, setMark } from "../../../../../server/managed-people.ts";

const wantedSchema = z.object({ id: z.string(), isAdmin: z.boolean() });
const change = changeAsked(wantedSchema, ({ isAdmin }) => setMark("isAdmin", isAdmin));

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ PUT: change });
