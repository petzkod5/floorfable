import Link from "next/link";
import type { ReactNode } from "react";

import type { User } from "../../lib/user.ts";
import { LogoMark } from "../Icons.tsx";
import { SECTIONS } from "./sections.ts";
import type { Section } from "./sections.ts";
import { Settings } from "./Settings.tsx";
import type { SettingsControl } from "./use-settings.ts";

type RailProps = {
  me: User;
  section: Section;
  control: SettingsControl;
  onGo: (section: Section) => void;
};

export function Rail({ me, section, control, onGo }: RailProps): ReactNode {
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
            onClick={() => onGo(other)}
          >
            {other.label}
          </button>
        ))}
      </nav>
      <Settings role={me.role} control={control} />
    </aside>
  );
}
