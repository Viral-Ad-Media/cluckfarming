import { EditorPage } from "../../_components/editor-page";

export const metadata = { title: "Edit Post" };

export default async function EditPost({ params, searchParams }: PageProps<"/admin/posts/[id]">) {
  const { id } = await params;
  return <EditorPage type="post" id={Number(id) || -1} searchParams={searchParams} />;
}
