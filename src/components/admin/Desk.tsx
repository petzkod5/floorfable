import { useEffect } from "react";
import type { ReactNode } from "react";

import type { AccessSettings } from "../../lib/access-rules.ts";
import type { User } from "../../lib/user.ts";
import { AccessLost } from "./AccessLost.tsx";
import { Rail } from "./Rail.tsx";
import { useSectionKey } from "./section-address.ts";
import { findSection } from "./sections.ts";
import type { Section } from "./sections.ts";
import { useHasAccess } from "./use-has-access.ts";
import { usePersonChange } from "./use-person-change.ts";
import type { PersonChange } from "./use-person-change.ts";
import { useSettings } from "./use-settings.ts";
import type { SettingsControl } from "./use-settings.ts";

import "./admin.css";

type DeskProps = { me: User; settings: AccessSettings };

export function Desk({ me, settings }: DeskProps): ReactNode {
  return useHasAccess(me.id) ? <OpenDesk me={me} settings={settings} /> : <AccessLost />;
}

function OpenDesk({ me, settings }: DeskProps): ReactNode {
  const control = useSettings(settings);
  const change = usePersonChange();
  const section = findSection(useSectionKey());
  return (
    <div className="desk">
      <Rail me={me} section={section} control={control} />
      <OpenSection key={section.key} me={me} section={section} control={control} change={change} />
    </div>
  );
}

type OpenSectionProps = { me: User; section: Section; control: SettingsControl; change: PersonChange };

function OpenSection({ me, section: { Page }, control, change }: OpenSectionProps): ReactNode {
  const { dismiss } = change;
  const { refresh } = control;

  useEffect(() => {
    dismiss();
    void refresh();
  }, [dismiss, refresh]);

  return <Page me={me} settings={control.settings} change={change} />;
}
