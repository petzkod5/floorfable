import { useState } from "react";
import type { ReactNode } from "react";

import { CredentialsForm } from "../../../account/CredentialsForm.tsx";
import { ProviderMark } from "../../../account/ProviderMark.tsx";
import { useAdmin } from "../AdminWorld.tsx";
import type { World } from "../world.ts";
import type { Visitor } from "./visitors.ts";

const SERVICES = [
  { id: "apple", label: "Apple" },
  { id: "github", label: "GitHub" },
] as const;

export function DoorForm({ visitor, onEnter }: { visitor: Visitor; onEnter: () => void }): ReactNode {
  const { world } = useAdmin();
  const [credentials, setCredentials] = useState({ email: visitor.email, password: "prototype" });
  const isCreating = visitor.person === null;
  return (
    <>
      {visitor.invite && (
        <>
          <h2>You&apos;re invited</h2>
          <p>Create an account to join the Floorfable Alpha. You can use any email, Apple or GitHub.</p>
        </>
      )}
      {!world.isSignInOn && (
        <p className="account-error" role="status">
          Floorfable is paused, so most people can&apos;t sign in right now.
        </p>
      )}
      <CredentialsForm
        acceptsUsername={false}
        isCreating={isCreating}
        working={false}
        credentials={credentials}
        errorIdFor={() => {}}
        onChange={setCredentials}
        onSubmit={async () => {
          onEnter();
          await Promise.resolve();
        }}
      />
      <p className="or">or</p>
      <div className="providers">
        {SERVICES.map(({ id, label }) => (
          <button key={id} type="button" title={`Continue with ${label}`} onClick={onEnter}>
            <ProviderMark id={id} />
            <span>Continue with {label}</span>
          </button>
        ))}
      </div>
      {!isCreating && world.isSignInOn && <p>{describeNewcomers(world)}</p>}
    </>
  );
}

function describeNewcomers({ newAccounts }: World): string {
  const words = {
    open: "New here? Create an account",
    invited: "Floorfable is in Alpha and is invite-only",
    closed: "Floorfable isn't taking new accounts right now.",
  };
  return words[newAccounts];
}
