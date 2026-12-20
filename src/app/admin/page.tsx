import { cookies } from "next/headers";
import { redirect } from "next/navigation";

import { verifySession, SESSION_COOKIE } from "@/lib/auth";
import AdminPanel from "./AdminPanel";
import Dashboard from "./Dashboard";

export default async function AdminPage() {
  const cookieStore = await cookies();
  const session = cookieStore.get(SESSION_COOKIE)?.value;

  if (!session) {
    return <AdminPanel />;
  }

  const authenticated = await verifySession(session);

  if (authenticated) {
    return <Dashboard />;
  }

  return <AdminPanel />;
}