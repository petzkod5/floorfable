import { z } from "zod";

import { adminRoute } from "../../../../../server/admin.ts";
import { changeAsked, setLeftOut } from "../../../../../server/managed-people.ts";

const wantedSchema = z.object({ id: z.string(), isLeftOut: z.boolean() });
const change = changeAsked(wantedSchema, ({ isLeftOut }) => setLeftOut(isLeftOut));

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ PUT: change });
