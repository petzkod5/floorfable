import type { ReactNode } from "react";

import { ActionButtons } from "../ActionButtons.tsx";
import { actionsForInvite } from "../actions.ts";
import { useAdmin } from "../AdminWorld.tsx";
import { CopyLink } from "../CopyLink.tsx";
import { InviteForm } from "../InviteForm.tsx";
import { stateOf } from "../rules.ts";
import { describeAgo, describeInvite } from "../words.ts";
import table from "./table.module.css";

export function InvitesTable(): ReactNode {
  const { world } = useAdmin();
  return (
    <>
      <header className={table["head"]}>
        <h1>Invites</h1>
      </header>
      <div className={table["invite"]}>
        <InviteForm />
      </div>
      <div className={table["scroll"]}>
        <table>
          <thead>
            <tr>
              <th>Sent to</th>
              <th>Status</th>
              <th>Sent</th>
              <th>By</th>
              <th aria-label="Actions" />
            </tr>
          </thead>
          <tbody>
            {world.invites.map((invite) => (
              <tr key={invite.id}>
                <td>{invite.email}</td>
                <td>{describeInvite(world, invite)}</td>
                <td>{describeAgo(world, invite.sentAt)}</td>
                <td>{invite.sentBy}</td>
                <td>
                  <div className={table["actions"]}>
                    {stateOf(world, invite) === "waiting" && <CopyLink to={invite.email} />}
                    <ActionButtons actions={actionsForInvite(world, invite)} />
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
