import type { ReactNode } from "react";

import type { ConnectedApp } from "../../lib/connected-apps.ts";
import { SettingsSection } from "../settings/SettingsSection.tsx";
import { useConnectedApps } from "./use-connected-apps.ts";

export function ConnectedApps(): ReactNode {
  const { reply, problem, isWorking, disconnect } = useConnectedApps();
  if (!reply && problem === null) {
    return null;
  }
  return (
    <SettingsSection title="Connected apps">
      {problem !== null && <p role="alert">{problem}</p>}
      {reply?.apps.map((app) => (
        <div key={app.id} className="setting">
          <span className="connected-app">
            {app.name}
            <span className="setting-note">{describeAccess(app)}</span>
          </span>
          <button
            type="button"
            disabled={isWorking}
            aria-label={`Disconnect ${app.name}`}
            onClick={() => disconnect(app.id)}
          >
            Disconnect
          </button>
        </div>
      ))}
      {reply && (
        <p className="setting-note">
          Claude and other apps can work on your Fables. Add this address there as a connector:{" "}
          <code className="app-address">{reply.address}</code>
        </p>
      )}
    </SettingsSection>
  );
}

function describeAccess({ mayChange, connectedAt }: ConnectedApp): string {
  const date = new Date(connectedAt).toLocaleDateString("en-US", { dateStyle: "medium" });
  return `${mayChange ? "May look and change" : "May only look"}, since ${date}`;
}
