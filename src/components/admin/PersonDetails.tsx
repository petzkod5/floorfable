import { useId, useRef } from "react";
import type { ReactNode, RefObject } from "react";

import type { SignInSetting } from "../../lib/access-rules.ts";
import type { ListedPerson } from "../../lib/people.ts";
import type { User } from "../../lib/user.ts";
import { CloseIcon } from "../Icons.tsx";
import { useBorrowedFocus } from "../use-borrowed-focus.ts";
import {
  describeAccess,
  describeEmergency,
  describeInviter,
  describeSeen,
  describeWaysIn,
  ROLE_NAMES,
} from "./describe-person.ts";
import { PersonActions } from "./PersonActions.tsx";
import { PersonHistory } from "./PersonHistory.tsx";
import { useCloseOnEscape } from "./use-close-on-escape.ts";
import type { PersonChange } from "./use-person-change.ts";

import "./person-details.css";

type PersonDetailsProps = {
  me: User;
  person: ListedPerson;
  settings: SignInSetting | null;
  loadedAt: number;
  isOutdated: boolean;
  change: PersonChange;
  whenGone: RefObject<HTMLElement | null>;
  onClose: () => void;
};

const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: "medium" });

export function PersonDetails(props: PersonDetailsProps): ReactNode {
  const { me, person, settings, loadedAt, isOutdated, change, whenGone, onClose } = props;
  const { id, email, role, isBlocked, isException, fables, joinedAt, lastSeenAt, signsInWith } = person;
  const box = useRef<HTMLElement>(null);
  const titleId = useId();
  useBorrowedFocus(box, true, whenGone);
  useCloseOnEscape(box, onClose);
  const facts = [
    ["Role", ROLE_NAMES[role]],
    ["Status", settings ? describeAccess(person, settings) : "Not certain right now"],
    ["Joined", dateFormat.format(joinedAt)],
    ["Last seen", describeSeen(lastSeenAt, loadedAt)],
    ["Signs in with", describeWaysIn(signsInWith)],
    ["Invited by", describeInviter(person)],
    ["Fables", String(fables)],
    ["In an emergency", describeEmergency(person)],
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
      <PersonActions me={me} person={person} isOutdated={isOutdated} change={change} />
      <PersonHistory key={[role, isBlocked, isException].join(" ")} id={id} />
    </aside>
  );
}
