import { cookies } from "next/headers";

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
    const provider = process.env.AI_PROVIDER?.toLowerCase();
    const aiAvailable =
      provider === "openai"
        ? Boolean(process.env.OPENAI_API_KEY)
        : provider === "gemini"
          ? Boolean(process.env.GEMINI_API_KEY)
          : !provider &&
            Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY);

    return (
      <Dashboard
        aiStatus={aiAvailable ? "ai" : "local-match"}
        readOnly={process.env.NODE_ENV === "production"}
      />
    );
  }

  return <AdminPanel />;
}