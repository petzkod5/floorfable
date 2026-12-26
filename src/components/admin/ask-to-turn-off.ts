import { countPeople } from "../../lib/audit.ts";
import { foreseeEmergency } from "./admin-api.ts";
import type { Question } from "./person-actions.ts";

export async function askToTurnOff(): Promise<Question | null> {
  const { isSignInOn, leaving, staying } = await foreseeEmergency();
  if (!isSignInOn) {
    return null;
  }
  const effects = [
    `This signs out ${countPeople(leaving)} right away, and nobody new can join.`,
    "Admins and people with an emergency exception can sign in. Everyone else has to wait until you turn it back on. Nothing is deleted.",
  ];
  return {
    title: "Turn sign-in off?",
    text: `${effects.join(" ")}\n\nStays signed in: ${staying.join(", ")}.`,
    toType: null,
  };
}
