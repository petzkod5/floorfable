import { z } from "zod";

import { roleSchema } from "./access-rules.ts";
import { auditEntrySchema } from "./audit.ts";

const costOfMonthSchema = z.object({ dollars: z.number(), withoutPrice: z.number() });
const costsSchema = z.object({ thisMonth: costOfMonthSchema, lastMonth: costOfMonthSchema });

const listedPersonSchema = z.object({
  id: z.string(),
  email: z.string(),
  role: roleSchema,
  isBlocked: z.boolean(),
  isException: z.boolean(),
  isLeftOut: z.boolean(),
  fables: z.number(),
  joinedAt: z.number(),
  lastSeenAt: z.number().nullable(),
  signsInWith: z.array(z.string()),
  invitedBy: z.string().nullable(),
  invitedAs: z.string().nullable(),
  costs: costsSchema,
});

export const peopleReplySchema = z.object({
  people: z.array(listedPersonSchema),
  month: z.number(),
  costs: z.object({ everyone: costsSchema, deleted: costsSchema }),
});
export const historyReplySchema = z.object({ entries: z.array(auditEntrySchema), hasOlder: z.boolean() });

export type CostOfMonth = z.infer<typeof costOfMonthSchema>;
export type Costs = z.infer<typeof costsSchema>;
export type ListedPerson = z.infer<typeof listedPersonSchema>;
export type PeopleReply = z.infer<typeof peopleReplySchema>;
export type HistoryReply = z.infer<typeof historyReplySchema>;
