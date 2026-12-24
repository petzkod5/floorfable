export function inviteLink(email: string): string {
  const code = [...email].map((letter) => letter.codePointAt(0)?.toString(36)).join("");
  return `https://floorfable.app/invite/${code.slice(0, 24)}`;
}

export function writeInviteEmail(email: string): { subject: string; text: string } {
  return {
    subject: "You're invited to Floorfable",
    text: `Floorfable turns a floor plan into a home you can walk through in 3D. It's in Alpha, and you're invited to try it.\n\nCreate your account: ${inviteLink(email)}\n\nThe link works once, within 24 hours. If you weren't expecting this, ignore it.`,
  };
}
