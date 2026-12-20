import { cookies } from "next/headers";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import AdminShell from "./AdminShell";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE)?.value;
  const authenticated =
    sessionToken !== undefined && (await verifySession(sessionToken));

  return authenticated ? <AdminShell>{children}</AdminShell> : children;
}
