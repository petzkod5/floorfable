import type { DatabaseSync } from "node:sqlite";

import { z } from "zod";

import { mayChangeSettings, staysSignedIn } from "../lib/access-rules.ts";
import type { AccessSettings, Standing } from "../lib/access-rules.ts";
import type { EmergencyReply } from "../lib/emergency.ts";
import type { AdminChange, AuditEntry } from "./admin-change.ts";
import { listPeople } from "./managed-people.ts";
import { findConfirmedAccount, letIn } from "./people.ts";
import { readSettings, saveSignIn } from "./settings.ts";

const SIGN_IN_OFF = { isSignInOn: false };
const holderSchema = z.object({ id: z.string() }).transform(({ id }) => id);

export function foreseeEmergency(database: DatabaseSync): EmergencyReply {
  const staying = listPeople(database).filter((person) => staysThrough({ ...person, isConfirmed: true }));
  const { isSignInOn } = readSettings(database);
  return { isSignInOn, leaving: countLeaving(database), staying: staying.map(({ email }) => email) };
}

export function setSignIn(isSignInOn: boolean): AdminChange<AccessSettings> {
  return {
    isAllowed: ({ role }) => mayChangeSettings(role),
    apply: (database) => {
      const settings = readSettings(database);
      const result = { ...settings, isSignInOn };
      if (settings.isSignInOn === isSignInOn) {
        return { result, entry: null };
      }
      return { result, entry: isSignInOn ? turnOn(database) : turnOff(database) };
    },
  };
}

function turnOff(database: DatabaseSync): AuditEntry {
  const signedOut = countLeaving(database);
  endSessions(database, (id) => !doesStay(database, id));
  saveSignIn(database, "off");
  return { action: "turned-sign-in-off", about: null, before: "on", after: "off", signedOut };
}

function turnOn(database: DatabaseSync): AuditEntry {
  endSessions(database, (id) => !isLetIn(database, id));
  saveSignIn(database, "on");
  return { action: "turned-sign-in-on", about: null, before: "off", after: "on" };
}

function countLeaving(database: DatabaseSync): number {
  const signedIn = findHolders(database, new Date()).filter((id) => isLetIn(database, id));
  return signedIn.filter((id) => !doesStay(database, id)).length;
}

function endSessions(database: DatabaseSync, isOver: (id: string) => boolean): void {
  const over = findHolders(database, new Date(0)).filter((id) => isOver(id));
  database.prepare("DELETE FROM sessions WHERE userId IN (SELECT value FROM json_each(?))").run(JSON.stringify(over));
}

function findHolders(database: DatabaseSync, workingAfter: Date): string[] {
  return database
    .prepare("SELECT DISTINCT userId AS id FROM sessions WHERE expiresAt > ?")
    .all(workingAfter.toISOString())
    .map((row) => holderSchema.parse(row));
}

function isLetIn(database: DatabaseSync, id: string): boolean {
  return typeof letIn(database, id) !== "string";
}

function doesStay(database: DatabaseSync, id: string): boolean {
  const account = findConfirmedAccount(database, id);
  return account !== null && staysThrough(account);
}

function staysThrough(person: Standing): boolean {
  return staysSignedIn(SIGN_IN_OFF, person);
}
