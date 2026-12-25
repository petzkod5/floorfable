import { useState } from "react";
import type { ReactNode } from "react";

import type { AccessSettings } from "../../lib/access-rules.ts";
import type { User } from "../../lib/user.ts";
import { Rail } from "./Rail.tsx";
import { SECTIONS } from "./sections.ts";

import "./admin.css";

type DeskProps = { me: User; settings: AccessSettings };

export function Desk({ me, settings: savedSettings }: DeskProps): ReactNode {
  const [settings, setSettings] = useState(savedSettings);
  const [section, setSection] = useState(SECTIONS[0]);
  return (
    <div className="desk">
      <Rail me={me} section={section} settings={settings} onGo={setSection} onSettings={setSettings} />
      <section.Page me={me} settings={settings} />
    </div>
  );
}
