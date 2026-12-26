import { sendPatiently } from "./patient-email.ts";

export async function emailInvite(to: string, link: string): Promise<boolean> {
  try {
    await sendPatiently("invite", {
      to,
      subject: "You're invited to Floorfable",
      text: [
        "Floorfable turns a floor plan into a home you can walk through in 3D. It's in Alpha, and you're invited to try it.",
        `Create your account: ${link}`,
        "The link works once, within 24 hours. If you weren't expecting this, ignore it.",
      ].join("\n\n"),
    });
    return true;
  } catch (error) {
    console.error("An invite wasn't emailed:", error);
    return false;
  }
}
