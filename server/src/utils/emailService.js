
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
      // body is only logged, never shown to the visitor
      const errorText = await response.text().catch(() => "");
      console.error(`Email send failed (${response.status}): ${errorText}`);
      return false;
    }

    return true;
  } catch (error) {
    // any failure is only logged
    console.error("Email send error:", error.message || error);
    return false;
  } finally {
    clearTimeout(timeoutId);
  }
}
