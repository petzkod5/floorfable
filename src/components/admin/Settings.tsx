import type { ReactNode } from "react";

import { mayChangeSettings } from "../../lib/access-rules.ts";
import type { AccessSettings, Role } from "../../lib/access-rules.ts";
import { BackupNow } from "./BackupNow.tsx";
import { NewAccountsChoice } from "./NewAccountsChoice.tsx";
import { SettingsNow } from "./SettingsNow.tsx";
import { SignInSwitch } from "./SignInSwitch.tsx";
import { TryAgain } from "./TryAgain.tsx";
import type { LastBackupState } from "./use-last-backup.ts";
import type { SettingsControl } from "./use-settings.ts";

type SettingsProps = { id: string; role: Role; control: SettingsControl; backup: LastBackupState; isOpen: boolean };
type KnownSettingsProps = Pick<SettingsProps, "role" | "control"> & { settings: AccessSettings };

export function Settings({ id, role, control, backup, isOpen }: SettingsProps): ReactNode {
  const { settings, refresh } = control;
  return (
    <section
      id={id}
      className="desk-access"
      aria-label="Settings"
      tabIndex={-1}
      data-open={isOpen || undefined}
      data-off={settings?.isSignInOn === false || undefined}
    >
      {settings === null ? (
        <TryAgain
          problem="Floorfable didn't answer, so it isn't certain which settings are saved."
          heir=".desk-access"
          onTry={refresh}
        />
      ) : (
        <KnownSettings role={role} control={control} settings={settings} />
      )}
      <BackupNow backup={backup} />
    </section>
  );
}

function KnownSettings({ role, control, settings }: KnownSettingsProps): ReactNode {
  const { saving, problems, change, refresh } = control;
  if (!mayChangeSettings(role)) {
    return <SettingsNow settings={settings} />;
  }
  return (
    <>
      <NewAccountsChoice
        newAccounts={settings.newAccounts}
        wanted={saving.newAccounts ?? null}
        problem={problems.newAccounts ?? null}
        onChange={change}
      />
      <SignInSwitch
        isSignInOn={settings.isSignInOn}
        wanted={saving.isSignInOn ?? null}
        problem={problems.isSignInOn ?? null}
        onChange={change}
        onAsked={refresh}
      />
    </>
  );
}
