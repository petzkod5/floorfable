import type { ReactNode } from "react";

import type { Invite } from "../../lib/invites.ts";
import { describeAgo, describeState } from "./describe-invite.ts";
import { InviteActions } from "./InviteActions.tsx";
import type { InviteEvents } from "./InviteActions.tsx";

type InvitesTableProps = {
  invites: Invite[];
  loadedAt: number;
  events: InviteEvents;
};

export function InvitesTable({ invites, loadedAt, events }: InvitesTableProps): ReactNode {
  if (invites.length === 0) {
    return <p className="desk-empty">Nobody has been invited yet.</p>;
  }
  return (
    <table className="desk-table desk-invites">
      <thead>
        <tr>
          <th scope="col">Sent to</th>
          <th scope="col">Status</th>
          <th scope="col">Sent</th>
          <th scope="col">By</th>
          <th scope="col">
            <span className="sr-only">Actions</span>
          </th>
        </tr>
      </thead>
      <tbody>
        {invites.map((invite) => (
          <tr key={invite.id}>
            <td>{invite.email}</td>
            <td>{describeState(invite, loadedAt)}</td>
            <td>{describeAgo(invite.sentAt, loadedAt)}</td>
            <td>{invite.sentBy}</td>
            <td>
              <InviteActions invite={invite} events={events} />
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
