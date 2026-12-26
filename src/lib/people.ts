import { z } from "zod";

import { roleSchema } from "./access-rules.ts";
import { auditEntrySchema } from "./audit.ts";

const listedPersonSchema = z.object({
  id: z.string(),
  email: z.string(),
  role: roleSchema,
  isBlocked: z.boolean(),
  isException: z.boolean(),
  fables: z.number(),
  joinedAt: z.number(),
  lastSeenAt: z.number().nullable(),
  signsInWith: z.array(z.string()),
  invitedBy: z.string().nullable(),
  invitedAs: z.string().nullable(),
});

export const peopleReplySchema = z.object({ people: z.array(listedPersonSchema) });
export const historyReplySchema = z.object({ entries: z.array(auditEntrySchema), hasOlder: z.boolean() });

export type ListedPerson = z.infer<typeof listedPersonSchema>;
export type PeopleReply = z.infer<typeof peopleReplySchema>;
export type HistoryReply = z.infer<typeof historyReplySchema>;
