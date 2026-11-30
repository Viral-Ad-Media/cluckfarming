import { TermsScreen } from "../_components/terms";

export const metadata = { title: "Categories" };

export default function Page({ searchParams }: PageProps<"/admin/categories">) {
  return <TermsScreen tax="categories" searchParams={searchParams} />;
}
