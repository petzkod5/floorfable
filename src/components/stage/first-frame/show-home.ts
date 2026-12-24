import { createContext } from "react";

export const ShowHome = createContext<(() => void) | null>(null);
