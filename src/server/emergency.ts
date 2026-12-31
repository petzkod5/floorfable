import { answerSignIn, mayChangeSettings, staysSignedIn } from "../lib/access-rules.ts";
import type { AccessSettings, Standing } from "../lib/access-rules.ts";
import type { EmergencyReply } from "../lib/emergency.ts";
import type { AdminChange } from "./admin-change.ts";
import { endConnectionsOf } from "./apps/connections.ts";
import type { AuditEntry } from "./audit-entries.ts";
import { currentDatabase } from "./current-database.ts";
import { listPeople } from "./managed-people.ts";
import { findPeopleWithAccess, findSessionHolders } from "./people.ts";
import { readSettings, saveSignIn } from "./settings.ts";

const SIGN_IN_OFF = { isSignInOn: false };

export async function foreseeEmergency(): Promise<EmergencyReply> {
  const settings = await readSettings();
  const people = await listPeople();
  const staying = people.filter((person) => staysThrough({ ...person, isConfirmed: true }));
  return {
    isSignInOn: settings.isSignInOn,
    leaving: await countLeaving(settings),
    staying: staying.map(({ email }) => email),
  };
}

export function setSignIn(isSignInOn: boolean): AdminChange<AccessSettings> {
  return {
    isAllowed: ({ role }) => mayChangeSettings(role),
    apply: async () => {
      const settings = await readSettings();
      const result = { ...settings, isSignInOn };
      if (settings.isSignInOn === isSignInOn) {
        return { result, entry: null };
      }
      return { result, entry: isSignInOn ? await turnOn(settings) : await turnOff(settings) };
    },
  };
}

async function turnOff(settings: AccessSettings): Promise<AuditEntry> {
  const signedOut = await countLeaving(settings);
  await endSessions((person) => !staysThrough(person));
  await saveSignIn("off");
  return { action: "turned-sign-in-off", about: null, before: "on", after: "off", signedOut };
}

async function turnOn(settings: AccessSettings): Promise<AuditEntry> {
  await endSessions((person) => answerSignIn(settings, person) !== "yes");
  await saveSignIn("on");
  return { action: "turned-sign-in-on", about: null, before: "off", after: "on" };
}

async function countLeaving(settings: AccessSettings): Promise<number> {
  const signedIn = await findSessionHolders(new Date());
  return signedIn.filter((person) => answerSignIn(settings, person) === "yes" && !staysThrough(person)).length;
}

async function endSessions(isOver: (person: Standing) => boolean): Promise<void> {
  const holders = await findPeopleWithAccess();
  const over = holders.filter((person) => isOver(person)).map(({ id }) => id);
  await currentDatabase()
    .deleteFrom("sessions")
    .where((eb) => eb("userId", "=", eb.fn.any(eb.val(over))))
    .execute();
  await endConnectionsOf(over);
}

function staysThrough(person: Standing): boolean {
  return staysSignedIn(SIGN_IN_OFF, person);
}
