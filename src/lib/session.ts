import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";

export type Editor = { id: string; name: string; email: string };

/** Returns the signed-in editor, or redirects to the sign-in page. */
export async function requireEditor(): Promise<Editor> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/sign-in");
  const { id, name, email } = session.user;
  return { id, name, email };
}
