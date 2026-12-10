// HTML templates for the emails we send (D9).
// We keep the templates in one place, separate from the sender, so the Brevo
// wrapper stays about "how to send" and this file stays about "what to say".

import { env } from "../config/env.js";

const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

// 2026-12-20T13:30:00Z -> "20 Dec 2026, 7:00 PM IST"
function formatIstDateTime(date) {
  const ist = new Date(new Date(date).getTime() + IST_OFFSET_MS);
  const day = ist.getUTCDate();
  const month = MONTH_NAMES[ist.getUTCMonth()];
  const year = ist.getUTCFullYear();

  let hours = ist.getUTCHours();
  const minutes = String(ist.getUTCMinutes()).padStart(2, "0");
  const suffix = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  if (hours === 0) {
    hours = 12;
  }

  return `${day} ${month} ${year}, ${hours}:${minutes} ${suffix} IST`;
}

// Email bodies go through mail clients that strip <style>, so we use inline
// styles only. We also keep the markup small: just enough to look like a real
// confirmation, not a marketing design.
//
// A mail client cannot be trusted to escape anything inside the HTML, so we
// escape every value we drop in.
function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function buildVenueLine(event) {
  if (event.mode === "online") {
    if (!event.onlineUrl) {
      return "Online event";
    }
    // The link is escaped, and the schema only allows http(s) links.
    const safeUrl = escapeHtml(event.onlineUrl);
    return `Online event: <a href="${safeUrl}">${safeUrl}</a>`;
  }
  // The venue is an object { name, address, city }. We join the parts that are filled in.
  const venue = event.venue || {};
  const parts = [venue.name, venue.address, venue.city].filter(Boolean);
  if (parts.length > 0) {
    return escapeHtml(parts.join(", "));
  }
  return "Venue to be announced";
}

// Builds { subject, html } for the confirmation mail.
// We take the pieces we need, not the whole Mongoose doc, so this function is
// easy to call from tests.
export function confirmationEmail({ registration, event, organization }) {
  const subject = `You're registered for ${event.name}`;

  const safeName = escapeHtml(registration.name || "there");
  const safeEventName = escapeHtml(event.name);
  const safeTicket = escapeHtml(registration.ticketCategoryName);
  const safeCode = escapeHtml(registration.registrationCode);
  const safeOrgName = escapeHtml(organization.name || "The organizer");
  const whenText = formatIstDateTime(event.startAt);
  const whereText = buildVenueLine(event);

  // A direct link back to the confirmation page, in case the person closed the tab.
  const confirmationUrl = `${env.appUrl}/event/${event.slug}/confirmed/${registration.registrationCode}`;

  const html = `
<div style="font-family: Arial, sans-serif; max-width: 560px; margin: 0 auto; padding: 24px; color: #1f2937;">
  <h2 style="margin: 0 0 16px; color: #111827;">You're registered 🎉</h2>
  <p style="margin: 0 0 16px;">Hi ${safeName},</p>
  <p style="margin: 0 0 20px;">
    Your spot for <strong>${safeEventName}</strong> is confirmed.
    Please keep this email for your records.
  </p>

  <div style="background: #f3f4f6; border-radius: 8px; padding: 16px 20px; margin: 0 0 20px;">
    <p style="margin: 0 0 8px;"><strong>Event:</strong> ${safeEventName}</p>
    <p style="margin: 0 0 8px;"><strong>When:</strong> ${whenText}</p>
    <p style="margin: 0 0 8px;"><strong>Where:</strong> ${whereText}</p>
    <p style="margin: 0 0 8px;"><strong>Ticket:</strong> ${safeTicket}</p>
    <p style="margin: 0;"><strong>Registration code:</strong>
      <span style="font-family: monospace; font-size: 15px;">${safeCode}</span>
    </p>
  </div>

  <p style="margin: 0 0 20px;">
    <a href="${confirmationUrl}"
       style="display: inline-block; background: #4f46e5; color: #ffffff;
              padding: 10px 18px; border-radius: 6px; text-decoration: none;">
      View your confirmation
    </a>
  </p>

  <p style="margin: 0 0 8px; font-size: 13px; color: #6b7280;">
    Hosted by ${safeOrgName}.
  </p>
  <p style="margin: 0; font-size: 13px; color: #6b7280;">
    If you did not sign up for this event, you can ignore this email.
  </p>
</div>
`;

  return { subject: subject, html: html };
}
