import { useId, useRef } from "react";
import type { ReactNode, RefObject } from "react";

import type { ListedPerson } from "../../lib/people.ts";
import type { User } from "../../lib/user.ts";
import { CloseIcon } from "../Icons.tsx";
import { useBorrowedFocus } from "../use-borrowed-focus.ts";
import { describeSeen, describeWaysIn, ROLE_NAMES } from "./describe-person.ts";
import { PersonActions } from "./PersonActions.tsx";
import { PersonHistory } from "./PersonHistory.tsx";
import { useCloseOnEscape } from "./use-close-on-escape.ts";

import "./person-details.css";

type PersonDetailsProps = {
  me: User;
  person: ListedPerson;
  loadedAt: number;
  whenGone: RefObject<HTMLElement | null>;
  onClose: () => void;
  onChanged: (done: string) => void;
};

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export function PersonDetails(props: PersonDetailsProps): ReactNode {
  const { me, person, loadedAt, whenGone, onClose, onChanged } = props;
  const { id, email, role, isBlocked, fables, joinedAt, lastSeenAt, signsInWith, invitedBy } = person;
  const box = useRef<HTMLElement>(null);
  const titleId = useId();
  useBorrowedFocus(box, true, whenGone);
  useCloseOnEscape(box, onClose);
  const facts = [
    ["Role", ROLE_NAMES[role]],
    ["Status", isBlocked ? "Blocked" : "Can sign in"],
    ["Joined", dateFormat.format(joinedAt)],
    ["Last seen", describeSeen(lastSeenAt, loadedAt)],
    ["Signs in with", describeWaysIn(signsInWith)],
    ["Invited by", invitedBy ?? "Nobody"],
    ["Fables", String(fables)],
  ] as const;

  return (
    <aside ref={box} className="desk-details" tabIndex={-1} aria-labelledby={titleId}>
      <header>
        <h2 id={titleId}>{email}</h2>
        <button type="button" aria-label="Close" onClick={onClose}>
          <CloseIcon />
        </button>
      </header>
      <dl>
        {facts.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <PersonActions me={me} person={person} onChanged={onChanged} />
      <PersonHistory key={`${role} ${String(isBlocked)}`} id={id} />
    </aside>
  );
}
