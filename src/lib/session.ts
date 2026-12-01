import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { can, toRole, type Capability, type Role } from "./roles";

export type Editor = { id: string; name: string; email: string; role: Role; image: string | null; bio: string };

/** Returns the signed-in user, or redirects to the sign-in page. */
export async function requireEditor(): Promise<Editor> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  const u = session.user as typeof session.user & { role?: string; bio?: string };
  return { id: u.id, name: u.name, email: u.email, image: u.image ?? null, role: toRole(u.role), bio: u.bio ?? "" };
}

/** Signed-in user with a capability, else back to the Dashboard with a notice. */
export async function requireCap(cap: Capability): Promise<Editor> {
  const me = await requireEditor();
  if (!can(me.role, cap)) redirect("/admin?denied=1");
  return me;
}

export async function requireAdmin() {
  return requireCap("manage_options");
}
