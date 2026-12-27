import { useId } from "react";
import type { ReactNode, RefObject } from "react";

import type { SignInSetting } from "../../lib/access-rules.ts";
import type { ListedPerson, PeopleReply } from "../../lib/people.ts";
import type { User } from "../../lib/user.ts";
import { CloseIcon } from "../Icons.tsx";
import { describeDay } from "./dates.ts";
import { describeCost, nameMonths } from "./describe-cost.ts";
import {
  describeAccess,
  describeEmergency,
  describeInviter,
  describeSeen,
  describeWaysIn,
  ROLE_NAMES,
} from "./describe-person.ts";
import { DetailsFrame } from "./DetailsFrame.tsx";
import { PersonActions } from "./PersonActions.tsx";
import { PersonHistory } from "./PersonHistory.tsx";
import type { Loaded } from "./use-loaded.ts";
import type { ChangeNote, PersonChange } from "./use-person-change.ts";

type PersonDetailsProps = {
  me: User;
  person: ListedPerson;
  settings: SignInSetting | null;
  loaded: Loaded<PeopleReply>;
  isOutdated: boolean;
  change: PersonChange;
  noteBefore: ChangeNote | null;
  whenGone: RefObject<HTMLElement | null>;
  onClose: () => void;
};

export function PersonDetails(props: PersonDetailsProps): ReactNode {
  const { me, person, settings, loaded, isOutdated, change, noteBefore, whenGone, onClose } = props;
  const { note } = change;
  const { id, email, role, isBlocked, isException, isLeftOut, fables, costs, joinedAt, lastSeenAt, signsInWith } =
    person;
  const titleId = useId();
  const months = nameMonths(loaded.data.month);
  const facts = [
    ["Role", ROLE_NAMES[role]],
    ["Status", settings ? describeAccess(person, settings) : "Not certain right now"],
    ["Joined", describeDay(joinedAt)],
    ["Last seen", describeSeen(lastSeenAt, loaded.loadedAt)],
    ["Signs in with", describeWaysIn(signsInWith)],
    ["Invited by", describeInviter(person)],
    ["Fables", String(fables)],
    [`Cost in ${months.thisMonth}`, describeCost(costs.thisMonth)],
    [`Cost in ${months.lastMonth}`, describeCost(costs.lastMonth)],
    ["In an emergency", describeEmergency(person)],
    ["In Usage", isLeftOut ? "Always left out" : "Counted"],
  ] as const;

  return (
    <DetailsFrame titleId={titleId} note={note === noteBefore ? null : note} whenGone={whenGone} onClose={onClose}>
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
      <PersonHistory key={[role, isBlocked, isException, isLeftOut].join(" ")} id={id} />
    </DetailsFrame>
  );
}
