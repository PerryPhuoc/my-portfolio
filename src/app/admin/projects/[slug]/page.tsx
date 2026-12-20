import ProjectEditor from "./ProjectEditor";

type PageProps = {
  params: Promise<{
    slug: string;
  }>;
};

export default async function Page({
  params,
}: PageProps) {
  const { slug } = await params;

  return <ProjectEditor mode="edit" slug={slug} />;
}