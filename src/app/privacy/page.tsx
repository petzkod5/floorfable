import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

import { LogoMark } from "../../components/Icons.tsx";
import { HowLong } from "../../components/privacy/HowLong.tsx";
import { OtherCompanies } from "../../components/privacy/OtherCompanies.tsx";
import { SupportLink } from "../../components/privacy/SupportLink.tsx";
import { WhatWeKeep } from "../../components/privacy/WhatWeKeep.tsx";
import { WhoSeesYourPlans } from "../../components/privacy/WhoSeesYourPlans.tsx";
import { YourChoices } from "../../components/privacy/YourChoices.tsx";

import "./privacy.css";

export const metadata: Metadata = {
  title: "Privacy · Floorfable",
  description: "What Floorfable keeps, who sees your plans, and how to have it deleted.",
};

const GITHUB = "https://github.com/petzkod5/floorfable";

export default function PrivacyPage(): ReactNode {
  return (
    <main className="long-page">
      <p className="plain-brand">
        <Link href="/" prefetch={false}>
          <LogoMark size={28} /> Floorfable
        </Link>
      </p>
      <h1>Privacy</h1>
      <p className="last-changed">
        Last changed: <time dateTime="2026-12-31">December 31, 2026</time>
      </p>
      <p>
        A plan of your home is private. This page says what Floorfable keeps, who sees it, and how to have it deleted.
      </p>
      <p>
        &ldquo;We&rdquo; are the people who make Floorfable: find us as <a href={GITHUB}>petzkod5 on GitHub</a>, or
        write to <SupportLink />.
      </p>
      <ul>
        <li>In Floorfable, only you can open your homes. Admins can&apos;t.</li>
        <li>Claude, an AI made by Anthropic, reads the pictures of your plans, and what you write to the assistant.</li>
        <li>We sell nothing about you. The app has no ads, and nothing in it follows you to other websites.</li>
        <li>
          We note which parts of Floorfable you use, so that we know what to improve. We don&apos;t share that with
          anyone.
        </li>
      </ul>
      <WhatWeKeep />
      <WhoSeesYourPlans />
      <OtherCompanies />
      <HowLong />
      <YourChoices />
    </main>
  );
}
