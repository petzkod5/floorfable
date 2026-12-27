import { z } from "zod";

const lastBackupSchema = z.object({
  takenAt: z.number(),
  problem: z.enum(["too-old", "in-the-future"]).nullable(),
});

export const lastBackupReplySchema = z.object({ last: lastBackupSchema.nullable() });

export type LastBackup = z.infer<typeof lastBackupSchema>;
export type LastBackupReply = z.infer<typeof lastBackupReplySchema>;
