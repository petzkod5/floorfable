import type { Metadata, Viewport } from "next";
import { Geist as geist } from "next/font/google";
import type { ReactNode } from "react";

import { prototypeCalled } from "../../../components/prototypes/sign-in/prototype-names.ts";
import { SignInPrototypes } from "../../../components/prototypes/sign-in/SignInPrototypes.tsx";

const font = geist({ subsets: ["latin"], variable: "--font-sign-in" });

export const metadata: Metadata = { title: "Sign-in prototypes · Floorfable" };

export const viewport: Viewport = { themeColor: "#2b2e33" };

export default async function SignInPrototypesPage({
  searchParams,
}: PageProps<"/prototypes/sign-in">): Promise<ReactNode> {
  const { show } = await searchParams;
  return (
    <div className={font.variable}>
      <SignInPrototypes first={prototypeCalled(show)} />
    </div>
  );
}
