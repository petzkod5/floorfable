import type { Invite } from "../../lib/invites.ts";
import type { InviteNews } from "./InviteNotes.tsx";

export function withoutEnded(news: InviteNews | null, latest: Invite[] | null): InviteNews | null {
  if (!news || !latest || "cancelled" in news) {
    return news;
  }
  return latest.some(({ id, state }) => id === news.sent.invite.id && state === "waiting") ? news : null;
}
