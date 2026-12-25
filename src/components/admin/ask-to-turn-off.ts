import { countPeople } from "../../lib/audit.ts";
import type { EmergencyReply } from "../../lib/emergency.ts";
import type { Question } from "./person-actions.ts";

export function askToTurnOff({ leaving, staying }: EmergencyReply): Question {
  const effects = [
    `This signs out ${countPeople(leaving)} right away, and nobody new can join.`,
    "Admins can sign in again. Everyone else has to wait until you turn it back on. Nothing is deleted.",
  ];
  return {
    title: "Turn sign-in off?",
    text: `${effects.join(" ")}\n\nStays signed in: ${staying.join(", ")}.`,
    toType: null,
  };
}
