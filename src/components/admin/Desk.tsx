import { useState } from "react";
import type { ReactNode } from "react";

import type { AccessSettings } from "../../lib/access-rules.ts";
import { Rail } from "./Rail.tsx";
import { SECTIONS } from "./sections.ts";

import "./admin.css";

export function Desk({ settings: savedSettings }: { settings: AccessSettings }): ReactNode {
  const [settings, setSettings] = useState(savedSettings);
  const [section, setSection] = useState(SECTIONS[0]);
  return (
    <div className="desk">
      <Rail section={section} settings={settings} onGo={setSection} onSettings={setSettings} />
      <main className="desk-main">
        <section.Page settings={settings} />
      </main>
    </div>
  );
}
