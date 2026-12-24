import type { Metadata } from "next";
import {
  Barlow_Semi_Condensed as barlow,
  Funnel_Display as funnelDisplay,
  Geist as geist,
  Red_Hat_Text as redHat,
  Schibsted_Grotesk as schibsted,
} from "next/font/google";
import type { ReactNode } from "react";

import "../(studio)/edit.css";
import "../(studio)/paint.css";
import "../(studio)/photo.css";
import "./prototypes.css";

const paper = barlow({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-paper" });
const oneLine = schibsted({ subsets: ["latin"], variable: "--font-one-line" });
const inside = redHat({ subsets: ["latin"], variable: "--font-inside" });
const rooms = funnelDisplay({ subsets: ["latin"], variable: "--font-rooms" });
const livePlan = geist({ subsets: ["latin"], variable: "--font-live-plan" });
const FONTS = [paper, oneLine, inside, rooms, livePlan].map(({ variable }) => variable).join(" ");

export const metadata: Metadata = { title: "Prototypes · Floorfable" };

export default function PrototypesLayout({ children }: { children: ReactNode }): ReactNode {
  return <div className={FONTS}>{children}</div>;
}
