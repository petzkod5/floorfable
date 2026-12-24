import type { ReactNode } from "react";

import { MenuView } from "../../../studio/menu/MenuView.tsx";
import { useAdmin } from "../AdminWorld.tsx";
import { describePerson, ROLE_NAMES } from "../words.ts";
import { Row } from "./Row.tsx";
import type { GoTo } from "./StudioMenu.tsx";

export function PeoplePage({ goTo }: { goTo: GoTo }): ReactNode {
  const { world } = useAdmin();
  return (
    <MenuView title="People" onBack={() => goTo("admin")}>
      {world.people.map((person) => (
        <Row
          key={person.id}
          icon={
            <i className="avatar" aria-hidden="true">
              {person.email.charAt(0).toUpperCase()}
            </i>
          }
          label={person.email}
          detail={[...(person.role === "member" ? [] : [ROLE_NAMES[person.role]]), describePerson(world, person)].join(", ")}
          onOpen={() => goTo({ person: person.id })}
        />
      ))}
    </MenuView>
  );
}
