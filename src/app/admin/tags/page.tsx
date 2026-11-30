import { TermsScreen } from "../_components/terms";

export const metadata = { title: "Tags" };

export default function Page({ searchParams }: PageProps<"/admin/tags">) {
  return <TermsScreen tax="tags" searchParams={searchParams} />;
}
