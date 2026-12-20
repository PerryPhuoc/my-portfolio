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
    const githubConfigured = Boolean(
      process.env.GITHUB_TOKEN &&
        process.env.GITHUB_OWNER &&
        process.env.GITHUB_REPO,
    );
    const storageStatus =
      process.env.NODE_ENV !== "production"
        ? "local"
        : githubConfigured
          ? "github"
          : "missing";
    const provider = process.env.AI_PROVIDER?.toLowerCase();
    const providerInvalid =
      Boolean(provider) && provider !== "openai" && provider !== "gemini";
    const aiConfigured =
      provider === "openai"
        ? Boolean(process.env.OPENAI_API_KEY)
        : provider === "gemini"
          ? Boolean(process.env.GEMINI_API_KEY)
          : !provider &&
            Boolean(process.env.OPENAI_API_KEY || process.env.GEMINI_API_KEY);
    const aiStatus = providerInvalid
      ? "error"
      : aiConfigured
        ? "ready"
        : "fallback";

    return (
      <Dashboard
        storageStatus={storageStatus}
        aiStatus={aiStatus}
      />
    );
  }

  return <AdminPanel />;
}