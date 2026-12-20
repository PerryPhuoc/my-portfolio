import { requireAdminPage } from "@/lib/admin-page-auth";
import ProjectEditor from "./ProjectEditor";

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function Page({
  params,
}: PageProps) {
  await requireAdminPage();
  const { slug } = await params;

  return (
    <ProjectEditor
      mode="edit"
      slug={slug}
      readOnly={process.env.NODE_ENV === "production"}
    />
  );
}