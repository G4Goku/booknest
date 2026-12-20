import "server-only";

import type { ReactElement } from "react";
import { render, toPlainText } from "react-email";
import { Resend } from "resend";

import { env } from "@/env";

const resend = env.RESEND_API_KEY ? new Resend(env.RESEND_API_KEY) : null;

type Email = { to: string; subject: string; body: ReactElement };

/**
 * Sends one email and says whether it worked. It doesn't throw: emails go out
 * after the database has saved, so a failed email must not look like a failed save.
 */
export async function sendEmail({
  to,
  subject,
  body,
}: Email): Promise<boolean> {
  const html = await render(body);
  // Some people and email apps only show plain text.
  const text = toPlainText(html);

  if (!resend) {
    // Emails contain secret links, so never write them to a production log.
    if (process.env.NODE_ENV === "production") {
      console.error("Email not sent: RESEND_API_KEY is missing");
      return false;
    }
    console.log(`\n--- Email to ${to}\nSubject: ${subject}\n\n${text}\n---\n`);
    return true;
  }

  // Resend returns errors instead of throwing them.
  const { error } = await resend.emails.send({
    from: env.EMAIL_FROM,
    to,
    subject,
    html,
    text,
  });
  if (error) console.error(`Email not sent: ${error.name}: ${error.message}`);
  return !error;
}
