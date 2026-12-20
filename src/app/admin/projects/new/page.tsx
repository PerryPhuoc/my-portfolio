import { requireAdminPage } from "@/lib/admin-page-auth";
import ProjectEditor from "../[slug]/ProjectEditor";

export default async function NewProjectPage() {
  await requireAdminPage();
  return (
    <ProjectEditor
      mode="create"
      readOnly={process.env.NODE_ENV === "production"}
    />
  );
}
