import { z } from "zod";

export const emergencyReplySchema = z.object({ leaving: z.number(), staying: z.array(z.string()) });

export type EmergencyReply = z.infer<typeof emergencyReplySchema>;
