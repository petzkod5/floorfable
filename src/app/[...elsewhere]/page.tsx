import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";
import type { ReactNode } from "react";

import { LazyDesk } from "../../components/admin/LazyDesk.tsx";
import type { User } from "../../lib/user.ts";
import { findAdmin } from "../../server/admin.ts";
import { db } from "../../server/db.ts";
import { readSettings } from "../../server/settings.ts";

type PageProps = { params: Promise<{ elsewhere: string[] }> };

const ADMIN = "admin";
const findVisitor = cache(async () => findAdmin(await headers()));

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  return (await findAdminAt(params)) ? { title: "Admin · Floorfable" } : {};
}

export default async function ElsewherePage({ params }: PageProps): Promise<ReactNode> {
  const admin = await findAdminAt(params);
  if (!admin) {
    notFound();
  }
  return <LazyDesk me={admin} settings={readSettings(await db())} />;
}

async function findAdminAt(params: PageProps["params"]): Promise<User | null> {
  const [{ elsewhere }, admin] = await Promise.all([params, findVisitor()]);
  return elsewhere.join("/") === ADMIN ? admin : null;
}
