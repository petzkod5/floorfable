import Link from "next/link";
import type { ReactNode } from "react";

import type { AccessSettings } from "../../lib/access-rules.ts";
import { LogoMark } from "../Icons.tsx";
import { NewAccountsChoice } from "./NewAccountsChoice.tsx";
import { SECTIONS } from "./sections.ts";
import type { Section } from "./sections.ts";

type RailProps = {
  section: Section;
  settings: AccessSettings;
  onGo: (section: Section) => void;
  onSettings: (settings: AccessSettings) => void;
};

export function Rail({ section, settings, onGo, onSettings }: RailProps): ReactNode {
  return (
    <aside className="desk-rail">
      <p className="desk-brand">
        <LogoMark size={26} /> Admin
        <Link href="/">Studio</Link>
      </p>
      <nav aria-label="Admin">
        {SECTIONS.map((other) => (
          <button
            key={other.key}
            type="button"
            aria-current={other.key === section.key ? "page" : undefined}
            onClick={() => onGo(other)}
          >
            {other.label}
          </button>
        ))}
      </nav>
      <section className="desk-access" aria-label="Settings">
        <NewAccountsChoice
          newAccounts={settings.newAccounts}
          onSaved={(newAccounts) => onSettings({ ...settings, newAccounts })}
        />
      </section>
    </aside>
  );
}
