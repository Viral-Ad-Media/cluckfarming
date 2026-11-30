import { eq } from "drizzle-orm";
import { notFound, redirect } from "next/navigation";
import { db } from "@/db";
import { user } from "@/db/schema";
import { requireAdmin } from "@/lib/session";
import { MessageNotice, Notice, PageTitle, sp } from "../../_components/ui";
import { UserForm } from "../../_components/user-form";

export const metadata = { title: "Edit User" };

export default async function EditUser({ params, searchParams }: PageProps<"/admin/users/[id]">) {
  const me = await requireAdmin();
  const { id } = await params;
  if (id === me.id) redirect("/admin/profile");
  const q = await searchParams;
  const [u] = await db.select().from(user).where(eq(user.id, id)).limit(1);
  if (!u) notFound();
  return (
    <>
      <PageTitle title={`Edit User ${u.name}`} action={{ href: "/admin/users/new", label: "Add New User" }} />
      <MessageNotice message={q.message} />
      {sp(q.error) && <Notice type="error">{sp(q.error)}</Notice>}
      <UserForm u={u} self={false} isAdmin />
    </>
  );
}
