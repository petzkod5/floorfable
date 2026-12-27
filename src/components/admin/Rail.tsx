import Link from "next/link";
import { useId, useState } from "react";
import type { ReactNode } from "react";

import type { User } from "../../lib/user.ts";
import { LogoMark } from "../Icons.tsx";
import { openSection } from "./section-address.ts";
import { SECTIONS } from "./sections.ts";
import type { Section } from "./sections.ts";
import { Settings } from "./Settings.tsx";
import { SettingsLine } from "./SettingsLine.tsx";
import { useLastBackup } from "./use-last-backup.ts";
import type { SettingsControl } from "./use-settings.ts";
import { warnAboutBackup } from "./words.ts";

import "./rail.css";

type RailProps = {
  me: User;
  section: Section;
  control: SettingsControl;
};

export function Rail({ me, section, control }: RailProps): ReactNode {
  const settingsId = useId();
  const [isOpen, setIsOpen] = useState(false);
  const backup = useLastBackup();
  return (
    <aside className="desk-rail">
      <p className="desk-brand">
        <LogoMark size={26} /> Admin
        <Link href="/" target="_top">
          Studio
        </Link>
      </p>
      <nav aria-label="Admin">
        {SECTIONS.map((other) => (
          <button
            key={other.key}
            type="button"
            aria-current={other.key === section.key ? "page" : undefined}
            onClick={() => openSection(other.key)}
          >
            {other.label}
          </button>
        ))}
      </nav>
      <SettingsLine
        settings={control.settings}
        warning={warnAboutBackup(backup.reply)}
        opens={settingsId}
        isOpen={isOpen}
        onToggle={() => setIsOpen(!isOpen)}
      />
      <Settings id={settingsId} role={me.role} control={control} backup={backup} isOpen={isOpen} />
    </aside>
  );
}
