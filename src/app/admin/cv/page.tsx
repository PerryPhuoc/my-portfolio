import { requireAdminPage } from "@/lib/admin-page-auth";
import CvGenerator from "./CvGenerator";

export default async function AdminCvPage() {
  await requireAdminPage();
  return <CvGenerator />;
}
