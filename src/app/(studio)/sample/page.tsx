import type { Metadata } from "next";
import { redirect } from "next/navigation";
import type { ReactNode } from "react";

import { Studio } from "../../../components/studio/Studio.tsx";
import { signedInUser } from "../../../server/signed-in-user.ts";

export const metadata: Metadata = { title: "Sample home · Floorfable" };

export default async function SamplePage(): Promise<ReactNode> {
  if (await signedInUser()) {
    redirect("/");
  }
  return <Studio user={null} />;
}
