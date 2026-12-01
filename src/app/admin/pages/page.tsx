import { PostsList } from "../_components/posts-list";

export const metadata = { title: "Pages" };

export default function PagesPage({ searchParams }: PageProps<"/admin/pages">) {
  return <PostsList type="page" searchParams={searchParams} />;
}
