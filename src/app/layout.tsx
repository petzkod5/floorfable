import "@fontsource-variable/geist";
import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import type { ReactNode } from "react";

import { findSiteAddress } from "../server/auth-address.ts";

import "./globals.css";
import "./plain-page.css";

const NAME = "Floorfable";

export async function generateMetadata(): Promise<Metadata> {
  await connection();
  return {
    metadataBase: findSiteAddress(),
    title: NAME,
    description: "Upload a floor plan and walk through it in 3D.",
    openGraph: {
      type: "website",
      siteName: NAME,
      title: "Floorfable: your floor plan as a home in 3D",
      description: "Upload a floor plan, walk through every room, and try furniture, wall colors and daylight.",
    },
    other: {
      "twitter:image:alt": "The upper floor of a furnished home from above, with evening sun on the beds and floors",
    },
  };
}

export const viewport: Viewport = { themeColor: "#1a1c1f", colorScheme: "dark" };

export default async function RootLayout({ children }: { children: ReactNode }): Promise<ReactNode> {
  await connection();
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
