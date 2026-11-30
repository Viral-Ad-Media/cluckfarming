import { EditTermScreen } from "../../_components/terms";

export const metadata = { title: "Edit Categories" };

export default async function Page({ params, searchParams }: PageProps<"/admin/categories/[id]">) {
  const { id } = await params;
  return <EditTermScreen tax="categories" id={Number(id) || -1} searchParams={searchParams} />;
}
