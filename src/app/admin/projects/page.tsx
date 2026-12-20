import { requireAdminPage } from "@/lib/admin-page-auth";
import ProjectsManager from "./ProjectsManager";

export default async function AdminProjectsPage() {
  await requireAdminPage();
  return <ProjectsManager readOnly={process.env.NODE_ENV === "production"} />;
}
