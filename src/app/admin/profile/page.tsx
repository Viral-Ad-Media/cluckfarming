import { requireEditor } from "@/lib/session";
import { MessageNotice, Notice, PageTitle, sp } from "../_components/ui";
import { UserForm } from "../_components/user-form";

export const metadata = { title: "Profile" };

export default async function Profile({ searchParams }: PageProps<"/admin/profile">) {
  const me = await requireEditor();
  const q = await searchParams;
  return (
    <>
      <PageTitle title="Profile" />
      <MessageNotice message={q.message} />
      {sp(q.error) && <Notice type="error">{sp(q.error)}</Notice>}
      <UserForm u={me} self isAdmin={me.role === "administrator"} />
    </>
  );
}
