"use server";

import { eq } from "drizzle-orm";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/db";
import { posts, session, user, userInvites } from "@/db/schema";
import { auth } from "@/lib/auth";
import { ROLES } from "@/lib/roles";
import { requireAdmin, requireEditor } from "@/lib/session";

const roleEnum = z.enum(Object.keys(ROLES) as [keyof typeof ROLES, ...(keyof typeof ROLES)[]]);
const back = (path: string, key: "message" | "error", text: string) => redirect(`${path}?${key}=${encodeURIComponent(text)}`);

export async function createUser(form: FormData) {
  await requireAdmin();
  const parsed = z
    .object({
      name: z.string().trim().min(1, "Enter a name"),
      email: z.email("Enter a valid email address").transform((e) => e.toLowerCase()),
      password: z.string().min(10, "Passwords need at least 10 characters"),
      role: roleEnum,
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) back("/admin/users/new", "error", parsed.error.issues.map((i) => i.message).join(". "));
  const { name, email, password, role } = parsed.data!;
  const ctx = await auth.$context;
  if (await ctx.internalAdapter.findUserByEmail(email)) back("/admin/users/new", "error", "That email address is already registered.");
  // The sign-up hook only lets invited emails in; the invite also carries the role.
  await db.insert(userInvites).values({ email, role }).onConflictDoUpdate({ target: userInvites.email, set: { role } });
  try {
    const created = await ctx.internalAdapter.createUser({ email, name, emailVerified: true }, { method: "admin" });
    await ctx.internalAdapter.linkAccount({
      providerId: "credential",
      accountId: created.id,
      userId: created.id,
      password: await ctx.password.hash(password),
    });
  } finally {
    await db.delete(userInvites).where(eq(userInvites.email, email));
  }
  back("/admin/users", "message", `New user ${name} created.`);
}

export async function updateUser(form: FormData) {
  const me = await requireEditor();
  const id = String(form.get("id"));
  const self = id === me.id;
  if (!self && me.role !== "administrator") redirect("/admin?denied=1");
  const path = self ? "/admin/profile" : `/admin/users/${id}`;
  const parsed = z
    .object({
      name: z.string().trim().min(1, "Enter a name").max(100),
      email: z.email("Enter a valid email address").transform((e) => e.toLowerCase()),
      bio: z.string().trim().max(2000).default(""),
      role: roleEnum.optional(),
      password: z.string().optional(),
    })
    .safeParse(Object.fromEntries(form));
  if (!parsed.success) back(path, "error", parsed.error.issues.map((i) => i.message).join(". "));
  const v = parsed.data!;
  const [clash] = await db.select({ id: user.id }).from(user).where(eq(user.email, v.email)).limit(1);
  if (clash && clash.id !== id) back(path, "error", "That email address is already used by another user.");
  // Administrators can't demote themselves, so the site always keeps one.
  const role = me.role === "administrator" && !self ? v.role : undefined;
  await db
    .update(user)
    .set({ name: v.name, email: v.email, bio: v.bio, ...(role ? { role } : {}), updatedAt: new Date() })
    .where(eq(user.id, id));
  if (v.password) {
    if (v.password.length < 10) back(path, "error", "Passwords need at least 10 characters.");
    const ctx = await auth.$context;
    const hash = await ctx.password.hash(v.password);
    const account = await ctx.internalAdapter.findCredentialAccount(id);
    if (account) await ctx.internalAdapter.updatePassword(id, hash);
    else await ctx.internalAdapter.linkAccount({ providerId: "credential", accountId: id, userId: id, password: hash });
    // Sign the user out everywhere else after a password change by an admin.
    if (!self) await db.delete(session).where(eq(session.userId, id));
  }
  back(path, "message", self ? "Profile updated." : "User updated.");
}

export async function deleteUser(form: FormData) {
  const me = await requireAdmin();
  const id = String(form.get("id"));
  if (id === me.id) back("/admin/users", "error", "You can't delete your own account.");
  // Like WordPress's "attribute all content to": posts move to the admin deleting the user.
  await db.update(posts).set({ authorId: me.id }).where(eq(posts.authorId, id));
  await db.delete(user).where(eq(user.id, id));
  back("/admin/users", "message", "User deleted. Their posts are now attributed to you.");
}
