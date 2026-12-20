import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { SESSION_COOKIE, verifySession } from "@/lib/auth";
import CvGenerator from "./CvGenerator";

export default async function AdminCvPage() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE)?.value;

  if (!sessionToken || !(await verifySession(sessionToken))) {
    redirect("/admin");
  }

  return <CvGenerator />;
}
