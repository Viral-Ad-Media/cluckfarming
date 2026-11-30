import { EditorPage } from "../../_components/editor-page";

export const metadata = { title: "Edit Page" };

export default async function EditPage({ params, searchParams }: PageProps<"/admin/pages/[id]">) {
  const { id } = await params;
  return <EditorPage type="page" id={Number(id) || -1} searchParams={searchParams} />;
}
