import { PostsList } from "../_components/posts-list";

export const metadata = { title: "Posts" };

export default function PostsPage({ searchParams }: PageProps<"/admin/posts">) {
  return <PostsList type="post" searchParams={searchParams} />;
}
