import { RevisionsPage } from "../../../_components/revisions";

export const metadata = { title: "Revisions" };

export default async function PageRevisions({ params, searchParams }: PageProps<"/admin/pages/[id]/revisions">) {
  const { id } = await params;
  return <RevisionsPage type="page" id={Number(id) || -1} searchParams={searchParams} />;
}
