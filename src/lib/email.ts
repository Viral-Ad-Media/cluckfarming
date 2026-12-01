import "server-only";

/**
 * Sends a transactional email through Resend (https://resend.com) when
 * RESEND_API_KEY is set. Without a key the message is written to the server
 * log instead, so password reset links still work in development.
 */
export async function sendEmail({ to, subject, text, html }: { to: string; subject: string; text: string; html: string }) {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.warn(`[email] RESEND_API_KEY is not set. Email to ${to} not sent.\nSubject: ${subject}\n${text}`);
    return;
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: process.env.EMAIL_FROM || "CluckFarming <onboarding@resend.dev>", to: [to], subject, text, html }),
  });
  if (!res.ok) console.error(`[email] Resend refused the message (${res.status}): ${await res.text()}`);
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

export function resetPasswordEmail(name: string, url: string) {
  const text = `Hi ${name},\n\nSomeone asked to reset the password for your CluckFarming editor account.\n\nTo choose a new password, open this link (it works for one hour):\n${url}\n\nIf this wasn't you, ignore this email and your password stays the same.\n`;
  const html = `<p>Hi ${esc(name)},</p><p>Someone asked to reset the password for your CluckFarming editor account.</p><p><a href="${esc(url)}" style="display:inline-block;background:#2271b1;color:#fff;padding:10px 18px;border-radius:4px;text-decoration:none">Choose a new password</a></p><p style="color:#646970">The link works for one hour. If this wasn't you, ignore this email and your password stays the same.</p>`;
  return { subject: "[CluckFarming] Password Reset", text, html };
}
