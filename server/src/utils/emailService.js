// A thin wrapper around the Brevo HTTP API (D9).
// We use a plain fetch instead of an SDK: one less dependency, and Brevo's
// "transactional email" endpoint takes a small JSON body.
//
// Why Brevo and not Nodemailer/SMTP: Render's Free plan blocks outbound SMTP
// ports, so we need a provider we can reach on HTTPS (port 443).
//
// This function NEVER throws. A failed send only logs a warning, so a mail
// problem can never undo a registration that already saved its seat.

import { env } from "../config/env.js";

const BREVO_URL = "https://api.brevo.com/v3/smtp/email";
const TIMEOUT_MS = 10000;

// True only when all three env vars are set. Missing any one means "skip".
function isEmailConfigured() {
  return Boolean(env.emailApiKey && env.emailFrom);
}

// Sends one email. Returns true on success, false on any failure or skip.
// Shape: { to, subject, html } — "to" is a plain email string.
export async function sendEmail({ to, subject, html }) {
  if (!isEmailConfigured()) {
    // A dev with no key sees this line and knows the mail was intentionally skipped.
    console.log(`Email skipped (EMAIL_API_KEY missing): "${subject}" -> ${to}`);
    return false;
  }

  // AbortController stops a slow Brevo request from hanging the response.
  const abortController = new AbortController();
  const timeoutId = setTimeout(() => abortController.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(BREVO_URL, {
      method: "POST",
      headers: {
        "api-key": env.emailApiKey,
        "content-type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: { email: env.emailFrom, name: env.emailFromName },
        to: [{ email: to }],
        subject: subject,
        htmlContent: html,
      }),
      signal: abortController.signal,
    });

    if (!response.ok) {
      // We read the body for the log only; we never show it to the visitor.
      const errorText = await response.text().catch(() => "");
      console.error(`Email send failed (${response.status}): ${errorText}`);
      return false;
    }

    return true;
  } catch (error) {
    // Network error, timeout, DNS, anything — we swallow it.
    console.error("Email send error:", error.message || error);
    return false;
  } finally {
    clearTimeout(timeoutId);
  }
}
