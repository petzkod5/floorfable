import type { Email } from "./email.ts";
import { startEmail, takeBackEmail } from "./lockout.ts";
import { sendPatiently } from "./patient-email.ts";

const MAX_AN_HOUR = { "password link": 5, "anything else": 3 };

export async function sendLimited(content: keyof typeof MAX_AN_HOUR, email: Email): Promise<void> {
  if (!(await startEmail(email.to, MAX_AN_HOUR[content]))) {
    return;
  }
  try {
    await sendPatiently(content, email);
  } catch (error) {
    await takeBackEmail(email.to);
    throw error;
  }
}
