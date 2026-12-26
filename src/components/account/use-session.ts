import { createContext, use } from "react";

export type Session = {
  userId: string;
  isSignedIn: boolean;
  wasSignedOut: boolean;
  noteSignedOut: () => void;
  noteSignedIn: () => void;
};

export const SessionContext = createContext<Session | null>(null);

export function useSession(): Session {
  const session = use(SessionContext);
  if (!session) {
    throw new Error("useSession needs a SessionProvider around it.");
  }
  return session;
}
