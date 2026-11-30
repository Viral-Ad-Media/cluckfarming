import "server-only";
import { betterAuth } from "better-auth";
import { APIError } from "better-auth/api";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { nextCookies } from "better-auth/next-js";
import { eq } from "drizzle-orm";
import { db, schema } from "@/db";
import { resetPasswordEmail, sendEmail } from "./email";

/**
 * Only these emails may create an account themselves (as administrators).
 * Administrators can add more users under Users > Add New.
 */
export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
}

export const auth = betterAuth({
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      user: schema.user,
      session: schema.session,
      account: schema.account,
      verification: schema.verification,
    },
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    revokeSessionsOnPasswordReset: true,
    // "Lost your password?" on the sign-in page. See lib/email.ts.
    sendResetPassword: async ({ user, url }) => {
      await sendEmail({ to: user.email, ...resetPasswordEmail(user.name || user.email, url) });
    },
  },
  user: {
    additionalFields: {
      role: { type: "string", defaultValue: "administrator", input: false },
      bio: { type: "string", defaultValue: "", input: false },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const email = user.email.toLowerCase();
          if (adminEmails().includes(email)) {
            return { data: { ...user, role: "administrator" } };
          }
          const [invite] = await db
            .select()
            .from(schema.userInvites)
            .where(eq(schema.userInvites.email, email))
            .limit(1);
          if (!invite) {
            throw new APIError("FORBIDDEN", {
              message: "Sign-ups are limited to site editors.",
            });
          }
          return { data: { ...user, role: invite.role } };
        },
      },
    },
  },
  plugins: [nextCookies()],
});
