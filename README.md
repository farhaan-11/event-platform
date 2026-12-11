# Event Platform

A small full-stack web app where an organizing group can sign up, create an event, build its landing page by picking the sections it wants, design a sign-up form, set ticket categories, and publish a public link. Anyone with the link can then register in a minute. The organizer sees every sign-up on a manage page and can export the list to a CSV.

Built as a take-home for **Addon Shareware** (December 2026).

## Live

- App: **https://event-platform-uspl.onrender.com**
- Demo video: https://www.loom.com/share/0fe102e480674c93a2483b153632f042
- Health check: `/api/health` returns `{ status, database }`

### Test account

Log in on the live link with this ready-made organization account. It already has one published event with a few registrations, so the dashboard and the manage page are not empty.

| | |
|---|---|
| Email | `jhondoe@gmail.com` |
| Password | `Jhon@12345` |

Demo event (public page, anyone can register): https://event-platform-uspl.onrender.com/event/zuno-ai-study-workshop

This account is shared, so to try edit, cancel or delete, please create your own event. You can also make your own organization: click **Sign up** on the live link. Any valid email works, with no approval step. There is no admin account, because the admin panel is a skipped bonus item.

> The service is on Render's free plan, so the first page after ~15 minutes of idle time takes about 50 seconds to wake up. Everything after that is instant.

## Tech stack

- **Frontend — React 19, Vite, Tailwind, React Router v8.** Vite is fast on boot and on save. Tailwind keeps the styles next to the markup. React Router v8 loads page data on route change, which suits list-and-detail screens.
- **Backend — Express 5 on Node 22.22+.** Small and well-known. Express 5 catches async errors on its own, so services don't wrap every call in `try/catch`.
- **Database — MongoDB (Atlas free cluster).** Each event has its own form fields and its own landing-page sections. Keeping those inside the event document lets a seat booking be one atomic update, with no transaction.
- **Auth — JWT in an `httpOnly` cookie.** Page JavaScript can't read the cookie, so a page-level XSS can't steal the login. The cookie is `sameSite=lax` and `secure` in production.
- **Passwords — Node's built-in `scrypt`.** No extra package. Runs off the main thread, memory-hard against GPU attacks. Random salt per password, stored as `salt:hash`.
- **File storage — AWS S3.** Render's disk is wiped on every deploy, so uploads need somewhere else. The IAM user we use is only allowed `s3:PutObject` into one prefix.
- **Email — Brevo HTTP API.** Render's free plan blocks outgoing SMTP, so an HTTPS API is the only way. Brevo's free tier sends 300 mails a day.
- **Validation — Zod, in a shared workspace.** The same schema file runs in the browser and in Node, so a rule never drifts between the two sides.

## Run it locally

You need **Node 22.22+**, a MongoDB connection string (local Mongo or a free Atlas cluster), and an S3 bucket if you want image uploads to work. Email is optional in dev — if the Brevo keys are empty, sending is skipped.

1. **Install everything** (one `node_modules` at the root — npm workspaces):
   ```
   npm install
   ```
2. **Copy** `server/.env.example` to `server/.env` and fill in the values. For the secret:
   ```
   node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
   ```
3. **Start** the server and the client together:
   ```
   npm run dev
   ```

The app opens at `http://localhost:5173`. Vite proxies `/api/*` to the Express server on port 5000, so the frontend and the backend behave as if they were one origin.

## Environment variables

Every value lives in `server/.env` locally, and in Render's dashboard in production.

| Name | What it is for |
|---|---|
| `NODE_ENV` | `production` turns on secure cookies and quiet logs. |
| `PORT` | The server port. Local dev uses 5000; Render sets its own value. |
| `APP_URL` | Base URL of the frontend. Used to build the "view your confirmation" link in emails. |
| `MONGODB_URI` | MongoDB connection string. Put the database name before the `?`. |
| `JWT_SECRET` | Signs the login cookie. Needs to be 32+ characters of random text. |
| `AWS_REGION` | The S3 bucket's region. |
| `AWS_S3_BUCKET` | Bucket for uploaded images. Only `event-platform/*` is public-readable. |
| `AWS_ACCESS_KEY_ID` | IAM user key. The user is only allowed `s3:PutObject` into that one prefix. |
| `AWS_SECRET_ACCESS_KEY` | IAM user secret. |
| `EMAIL_API_KEY` | Brevo API key. Leave empty in dev to skip sending. |
| `EMAIL_FROM` | Sender address. Must be verified in Brevo. |
| `EMAIL_FROM_NAME` | Sender name shown in the inbox. |

## Project structure

```
client/   React + Vite + Tailwind. One file per page, one per feature component.
server/   Express 5. Routes -> middleware -> controllers -> services -> models.
shared/   Zod schemas, constants and validateAnswers. Both sides import from here.
```

Inside `server/src`:

```
config/       env loader, Mongo connection, S3 client
routes/       one file per feature (auth, event, public, dashboard ...)
controllers/  only read req and send res
services/     business logic; every DB query filters by organizationId
models/       Mongoose models for Organization, Event, Registration
middlewares/  requireAuth, validate (Zod), rateLimiters, errorHandler, upload (multer)
utils/        AppError, token, password, slugify, emailService, csv, excel, imageType
```

## Database

Three MongoDB collections:

- **Organization** — the account. Name, email (unique), phone, `scrypt` password hash, logo, description, `isActive` flag.
- **Event** — owned by one organization. Slug (unique public URL), name, description, category, start and end time, mode (online or offline), venue or online link, organizer contact, status (draft, published, cancelled), the registration window, the seat limit, and three pieces kept inside the event: `ticketCategories`, `formFields` and `landingPage`. These three sit inside the event because they are small, always read together, and keeping them in one document makes seat booking race-safe in a single update.
- **Registration** — one per person per event. Links back to the event and the org, a unique `REG-XXXXXXXX` code, the chosen ticket (id and a copy of the name), name/email/phone, and every form answer with its label and type — so later form edits never break old registrations.

## Features, by PDF module

**1. Sign-up and auth.** Name, email, phone, password, optional logo and description. Login and logout. The login is a 7-day `httpOnly` cookie. Passwords use `scrypt` with a random salt; wrong email and wrong password return the same message. Every private route runs `requireAuth`, and every DB query filters by `organizationId` — one org can't read another's data, and a request for someone else's id returns 404 (not 403, which would reveal the id exists).

**2. Dashboard.** Total events, active events and total registrations at the top. The event list splits into Upcoming and Past. The five latest registrations sit on the side, and a Create event button sits above the list.

**3. Event creation.** Name, description, category, date, start and end time, mode (online or offline), venue or online link, organizer name and contact. Banner and logo upload to S3. The server checks the real first bytes of the file (not only the browser's `Content-Type`), so a `.exe` renamed `.png` is rejected.

**4. Landing page builder.** One template. A fixed hero on top and the registration card at the bottom; between them the organizer adds and reorders sections from seven types: About, Schedule, Speakers, Sponsors, Venue, FAQs, Contact. A colour, a font and a light/dark theme apply across the page. A separate **Preview** page shows what a visitor will see.

**5. Form builder.** Add and remove fields, mark required or optional, and pick a type: short text, long text, email, phone, number, date, dropdown, radio or checkbox. Dropdown, radio and checkbox fields have an options editor. Full Name and Email are locked; Phone is default but removable. One shared `validateAnswers` function runs in the browser and on the server, so a rule never drifts between the two.

**6. Tickets and capacity.** Multiple categories per event (name + quantity), one event-wide seat limit, and a registration start and end date. The public page shows remaining seats per ticket. Registration stops automatically when the window ends, every seat is taken, or the organizer closes it.

**7. Publishing and public link.** Each event gets a readable URL: `/event/<slug>`. The slug is made from the name on creation and never changes, so a shared link always opens the same event. Publish, unpublish, close/reopen and cancel are state transitions; the server returns a clear 409 when the current state doesn't allow the action.

**8. Registration.** The public page shows the landing page, a ticket picker and the form. On submit the server checks the ticket belongs to this event, runs `validateAnswers`, rejects a duplicate email, and books the seat in one conditional update (`soldCount < quantity AND registeredCount < maxRegistrations`, then `$inc` both counters). Two people clicking at the same moment can't both get the last seat. The visitor sees a confirmation page and a matching email; an email failure is only logged, never fails the save.

**9. Manage page.** Per-event stats (total, per-category, seats remaining). The full participant list with search by name/email/phone, filter by ticket and date range, and one-click CSV and Excel (.xlsx) exports. The Excel file has a colored heading, readable column widths and phone numbers kept as text, because a CSV cannot hold any formatting. The CSV writes UTF-8 with a BOM so Excel reads Hindi names, quotes every cell, and prefixes any cell starting with `= + - @` so a spreadsheet won't evaluate it as a formula. Event actions on the same page: edit, close, publish/unpublish, cancel and delete.

**11. UI/UX.** Responsive at 375, 768 and 1280 px. Every data screen has a loading spinner, an empty state and an error message with a Try again button. Event setup is a five-step stepper (Details → Landing → Form → Tickets → Publish); each step saves on its own.

## Bonus items I skipped and why

Three days is a tight window, so I chose to finish every Core module cleanly rather than add half-done bonus features. These are the items I left out on purpose:

- Admin panel for the platform owner
- QR code on the confirmation ticket
- Second landing-page template; drag-and-drop section reorder (up/down works)
- Multiple event images and a promo video link
- File upload form field
- Min/max custom rules on form fields
- Registrations-over-time chart

## Known issues

- **Unused S3 uploads.** If the organizer picks an image but never saves the event, the file stays in the bucket. No cleanup job yet.
- **Renaming a dropdown option** does not rewrite old registrations' stored answers. Rename the options before people start registering, or the old value stays as it was.
- **Emails from a Gmail sender** may land in spam on Brevo's free plan until the sender domain is verified. The submission uses a verified sender address.
- **The Render free dyno sleeps** after 15 minutes of idle; the next request takes about 50 seconds to wake up.
- **CSV and Excel exports** load the whole filtered list into memory. Fine for a demo; a real deployment would stream rows.
- **Client bundle** is above 500 KB; Vite warns at build time. It still ships and works.

## Assumptions

The PDF says: when a requirement is unclear, make a reasonable assumption and write it down. Mine:

| # | Assumption |
|---|---|
| A1 | One registration per email per event. |
| A2 | Full Name and Email are locked form fields; Phone is added by default but can be removed. |
| A3 | An event with registrations cannot be deleted — cancel it instead. |
| A4 | A cancelled event is final and cannot be reopened. |
| A5 | An "active event" is a published event whose end time has not yet passed. |
| A6 | Landing-page edits go live on save; there is no separate draft copy of the page. |
| A7 | The slug never changes after the event is created. |
| A8 | The GitHub repo is public (the reviewer ID line in the PDF is a placeholder). |
| A9 | For an online event, the PDF's "venue/location" field is the online link. |
| A10 | An event happens on one day, with one date and a start and end time. |
| A11 | The API accepts all nine form-field types from day one, even if the UI adds some later. |
| A12 | The Phone field can be renamed or removed, but not switched to a different type. |

## Deploy on Render

One Render Web Service, free plan, Singapore region, auto-deploys on push to `main`.

- **Build:** `npm install --include=dev && npm run build`
- **Start:** `npm start`
- **Health check:** `/api/health`
- **Node version:** 24.x (set with the `NODE_VERSION` env var)
- **Env vars:** every row in the table above

The Express server serves `/api/*` **and** the built React client from the same port, so there is no CORS and no cross-site cookie to configure.
