"use client";

import { useState } from "react";
import type { ReactNode } from "react";

import { AccountFrame } from "../../../account/AccountFrame.tsx";
import { useAdmin } from "../AdminWorld.tsx";
import { join, signIn } from "../changes.ts";
import type { VariantKey } from "../variants.ts";
import { DoorControls } from "./DoorControls.tsx";
import { DoorForm } from "./DoorForm.tsx";
import { DoorMessage } from "./DoorMessage.tsx";
import { answerVisitor, findVisitors } from "./visitors.ts";
import type { Visitor } from "./visitors.ts";

export function FrontDoor({ variant }: { variant: VariantKey }): ReactNode {
  const { world, apply } = useAdmin();
  const [visitorId, setVisitorId] = useState("stranger");
  const [arrived, setArrived] = useState<string | null>(null);
  const [isTrying, setIsTrying] = useState(false);
  const visitors = findVisitors(world);
  const visitor = visitors.find(({ id }) => id === visitorId) ?? visitors.at(0);
  if (!visitor) {
    return null;
  }

  function choose(id: string): void {
    setVisitorId(id);
    setArrived(null);
    setIsTrying(false);
  }

  function enter({ person, email, invite }: Visitor): void {
    if (visitor && answerVisitor(world, visitor) !== "in") {
      setIsTrying(true);
      return;
    }
    apply(person ? signIn(person) : join(email, invite));
    setArrived(email);
  }

  return (
    <>
      <AccountFrame>
        <DoorPane
          visitor={visitor}
          arrived={arrived}
          isTrying={isTrying}
          onEnter={() => enter(visitor)}
          onSignIn={() => choose("priya@example.com")}
        />
      </AccountFrame>
      <DoorControls variant={variant} visitors={visitors} visitor={visitor} onChoose={choose} />
    </>
  );
}

type DoorPaneProps = {
  visitor: Visitor;
  arrived: string | null;
  isTrying: boolean;
  onEnter: () => void;
  onSignIn: () => void;
};

function DoorPane({ visitor, arrived, isTrying, onEnter, onSignIn }: DoorPaneProps): ReactNode {
  const { world } = useAdmin();
  const answer = answerVisitor(world, visitor);
  if (arrived !== null) {
    return (
      <div className="account-message" role="status">
        <h2>{visitor.person ? "Signed in" : "Account created"}</h2>
        <p>
          <strong>{arrived}</strong> goes to the studio now.
        </p>
      </div>
    );
  }
  const isRefusedNow = visitor.person === null ? answer !== "in" : isTrying && answer !== "in";
  if (isRefusedNow) {
    return <DoorMessage answer={answer} onSignIn={onSignIn} />;
  }
  return <DoorForm key={visitor.id} visitor={visitor} onEnter={onEnter} />;
}
