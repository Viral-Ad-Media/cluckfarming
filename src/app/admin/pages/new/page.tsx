import { EditorPage } from "../../_components/editor-page";

export const metadata = { title: "Add New Page" };

export default function NewPage({ searchParams }: PageProps<"/admin/pages/new">) {
  return <EditorPage type="page" searchParams={searchParams} />;
}
