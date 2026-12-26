import type { ReactNode } from "react";

import { mayChangeSettings } from "../../lib/access-rules.ts";
import type { AccessSettings, Role } from "../../lib/access-rules.ts";
import { NewAccountsChoice } from "./NewAccountsChoice.tsx";
import { SettingsNow } from "./SettingsNow.tsx";
import { SignInSwitch } from "./SignInSwitch.tsx";
import { TryAgain } from "./TryAgain.tsx";
import type { SettingsControl } from "./use-settings.ts";

type SettingsProps = { role: Role; control: SettingsControl };

export function Settings({ role, control }: SettingsProps): ReactNode {
  const { settings, refresh } = control;
  return (
    <section
      className="desk-access"
      aria-label="Settings"
      tabIndex={-1}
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
    </section>
  );
}

function KnownSettings({ role, control, settings }: SettingsProps & { settings: AccessSettings }): ReactNode {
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
