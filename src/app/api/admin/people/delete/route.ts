import { z } from "zod";

import { adminRoute } from "../../../../../server/admin.ts";
import { changeAsked, deleteAccount } from "../../../../../server/managed-people.ts";

const MAX_LENGTH = 20_000;
const wantedSchema = z.object({ id: z.string(), typedEmail: z.string().trim().toLowerCase() });
const remove = changeAsked(wantedSchema, ({ typedEmail }) => deleteAccount(typedEmail), MAX_LENGTH);

export const { GET, HEAD, POST, PUT, PATCH, DELETE, OPTIONS } = adminRoute({ POST: remove });
