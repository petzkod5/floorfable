import Link from "next/link";
import type { ReactNode } from "react";

import { mayChangeSettings } from "../../lib/access-rules.ts";
import type { AccessSettings } from "../../lib/access-rules.ts";
import type { User } from "../../lib/user.ts";
import { LogoMark } from "../Icons.tsx";
import { NewAccountsChoice } from "./NewAccountsChoice.tsx";
import { SECTIONS } from "./sections.ts";
import type { Section } from "./sections.ts";
import { SettingsNow } from "./SettingsNow.tsx";
import { SignInSwitch } from "./SignInSwitch.tsx";

type RailProps = {
  me: User;
  section: Section;
  settings: AccessSettings;
  onGo: (section: Section) => void;
  onSettings: (settings: AccessSettings) => void;
};

export function Rail({ me, section, settings, onGo, onSettings }: RailProps): ReactNode {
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
      <section className="desk-access" aria-label="Settings" data-off={!settings.isSignInOn || undefined}>
        {mayChangeSettings(me.role) ? (
          <>
            <NewAccountsChoice
              newAccounts={settings.newAccounts}
              onSaved={(newAccounts) => onSettings({ ...settings, newAccounts })}
            />
            <SignInSwitch
              isSignInOn={settings.isSignInOn}
              onSaved={(isSignInOn) => onSettings({ ...settings, isSignInOn })}
            />
          </>
        ) : (
          <SettingsNow settings={settings} />
        )}
      </section>
    </aside>
  );
}
