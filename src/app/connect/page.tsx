import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { BrandMark } from "../../components/account/BrandMark.tsx";
import { ConsentForm } from "../../components/connect/ConsentForm.tsx";
import { firstValue } from "../../lib/redirect.ts";
import type { SearchParam } from "../../lib/redirect.ts";
import { findAskingApp } from "../../server/apps/asking-app.ts";
import { signedInUser } from "../../server/signed-in-user.ts";

import "../(account)/account.css";
import "./connect.css";

type PageProps = { searchParams: Promise<Record<string, SearchParam>> };

export const metadata: Metadata = { title: "Connect an app · Floorfable", referrer: "no-referrer" };

const NOTHING_TO_CONNECT = (
  <div className="account-message">
    <h2>That didn&apos;t work</h2>
    <p>This request to connect an app is wrong or too old. Go back to the app and connect it again from there.</p>
    <p className="account-links">
      <Link href="/" prefetch={false}>
        Go to Floorfable
      </Link>
    </p>
  </div>
);

export default async function ConnectPage({ searchParams }: PageProps): Promise<ReactNode> {
  const params = await searchParams;
  const query = asQuery(params);
  const app = firstValue(params["error"]) === null ? await findAskingApp(query) : null;
  if (!app) {
    return <ConnectFrame>{NOTHING_TO_CONNECT}</ConnectFrame>;
  }
  const user = await signedInUser();
  if (!user) {
    redirect(`/connect/sign-in?${query}`);
  }
  return (
    <ConnectFrame>
      <ConsentForm app={app} query={query} email={user.email} />
    </ConnectFrame>
  );
}

function ConnectFrame({ children }: { children: ReactNode }): ReactNode {
  return (
    <main className="account-page">
      <div className="account-pane">
        <h1>
          <BrandMark /> Floorfable
        </h1>
        {children}
      </div>
    </main>
  );
}

function asQuery(params: Record<string, SearchParam>): string {
  const pairs = Object.entries(params).flatMap(([name, value = []]) =>
    [value].flat().map((one): [string, string] => [name, one]),
  );
  return new URLSearchParams(pairs).toString();
}
