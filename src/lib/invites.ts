import { z } from "zod";

import { inviteStateSchema } from "./access-rules.ts";

const inviteSchema = z.object({
  id: z.string(),
  email: z.string(),
  sentBy: z.string(),
  sentAt: z.number(),
  expiresAt: z.number(),
  state: inviteStateSchema,
  hasAccount: z.boolean(),
  hasFailedEmail: z.boolean(),
  usedBy: z.string().nullable(),
});

export const invitesReplySchema = z.object({ invites: z.array(inviteSchema), now: z.number() });
export const sentInviteReplySchema = z.object({ invite: inviteSchema, wasEmailed: z.boolean() });
export const inviteLinkReplySchema = z.object({ link: z.string() });

export type Invite = z.infer<typeof inviteSchema>;
export type InvitesReply = z.infer<typeof invitesReplySchema>;
export type SentInviteReply = z.infer<typeof sentInviteReplySchema>;
export type InviteLinkReply = z.infer<typeof inviteLinkReplySchema>;
