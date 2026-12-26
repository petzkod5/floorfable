export const SIGN_IN_SERVICES = ["google", "apple", "github", "pocket-id"] as const;

export type SignInButton = { id: (typeof SIGN_IN_SERVICES)[number]; label: string };
