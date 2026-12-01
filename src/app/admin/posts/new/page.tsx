import { EditorPage } from "../../_components/editor-page";

export const metadata = { title: "Add New Post" };

export default function NewPost({ searchParams }: PageProps<"/admin/posts/new">) {
  return <EditorPage type="post" searchParams={searchParams} />;
}
