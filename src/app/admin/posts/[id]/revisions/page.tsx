import { RevisionsPage } from "../../../_components/revisions";

export const metadata = { title: "Revisions" };

export default async function PostRevisions({ params, searchParams }: PageProps<"/admin/posts/[id]/revisions">) {
  const { id } = await params;
  return <RevisionsPage type="post" id={Number(id) || -1} searchParams={searchParams} />;
}
