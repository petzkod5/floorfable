import type { ReactNode } from "react";

import { hasLinkToCopy } from "../../lib/access-rules.ts";
import type { Invite } from "../../lib/invites.ts";
import { CopyLink } from "./CopyLink.tsx";
import { describeAgo, describeState } from "./describe-invite.ts";

type InvitesTableProps = {
  invites: Invite[];
  loadedAt: number;
  onProblem: (problem: string | null) => void;
};

export function InvitesTable({ invites, loadedAt, onProblem }: InvitesTableProps): ReactNode {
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
            <span className="sr-only">Link</span>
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
            <td>{hasLinkToCopy(invite.state) && <CopyLink invite={invite} onProblem={onProblem} />}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
