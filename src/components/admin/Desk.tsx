import { useState } from "react";
import type { ReactNode } from "react";

import type { AccessSettings } from "../../lib/access-rules.ts";
import type { User } from "../../lib/user.ts";
import { AccessLost } from "./AccessLost.tsx";
import { Rail } from "./Rail.tsx";
import { SECTIONS } from "./sections.ts";
import type { Section } from "./sections.ts";
import { useHasAccess } from "./use-has-access.ts";
import { usePersonChange } from "./use-person-change.ts";
import { useSettings } from "./use-settings.ts";

import "./admin.css";

type DeskProps = { me: User; settings: AccessSettings };

export function Desk({ me, settings }: DeskProps): ReactNode {
  return useHasAccess(me.id) ? <OpenDesk me={me} settings={settings} /> : <AccessLost />;
}

function OpenDesk({ me, settings }: DeskProps): ReactNode {
  const control = useSettings(settings);
  const change = usePersonChange();
  const [section, setSection] = useState(SECTIONS[0]);

  function go(wanted: Section): void {
    setSection(wanted);
    change.dismiss();
    void control.refresh();
  }

  return (
    <div className="desk">
      <Rail me={me} section={section} control={control} onGo={go} />
      <section.Page me={me} settings={control.settings} change={change} />
    </div>
  );
}
