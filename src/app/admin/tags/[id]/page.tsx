import { EditTermScreen } from "../../_components/terms";

export const metadata = { title: "Edit Tags" };

export default async function Page({ params, searchParams }: PageProps<"/admin/tags/[id]">) {
  const { id } = await params;
  return <EditTermScreen tax="tags" id={Number(id) || -1} searchParams={searchParams} />;
}
