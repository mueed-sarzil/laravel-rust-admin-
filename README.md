<p align="center">
  <img src="docs/images/banner.svg" alt="Laravel for Rust Admin: a full-stack admin console and blog" width="100%">
</p>

# Laravel Rust Admin

A full-stack admin console and blog platform built with **[Laravel for Rust](https://laravel.com/rust/docs)** on the backend and **Inertia + React + TypeScript + Tailwind CSS ([Flux for React](https://fluxui.dev/react))** on the frontend.

It ships role-based access control, a blog editor, user management, workspace branding, and sign-in security policies: forced password rotation with email reminders, email two-factor authentication, and trusted devices. A token-based **REST API** lets mobile apps and other services log in and manage the user's profile.

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Requirements](#requirements)
- [Installation](#installation)
- [Running the app](#running-the-app)
- [Demo accounts](#demo-accounts)
- [Configuration](#configuration)
- [Payments (SSLCommerz)](#payments-sslcommerz)
- [REST API](#rest-api)
- [Useful commands](#useful-commands)
- [Testing and code quality](#testing-and-code-quality)
- [Project structure](#project-structure)
- [Security notes](#security-notes)
- [Troubleshooting](#troubleshooting)

---

## Features

### Dashboard
- Greeting banner with quick actions (**New post**, **Manage users**).
- KPI cards for total posts, published articles, registered users, and permissions, each linking to its section.
- **Publishing health** donut chart (published vs. drafts).
- **Top authors** and **role distribution** bar charts.
- Recent posts table, plus a summary of the signed-in user's own roles and permissions.

### Blog posts
- Create, edit, view, and delete posts with a **rich text editor** (bold, italic, underline, headings, lists, quotes, code, links, write/preview toggle).
- Draft and **published** states, auto-generated slugs, excerpts, and estimated read time.
- Ownership rules: authors manage their own posts; editors and admins can manage any post.
- Paginated list with author avatars and status badges.

### Access control (RBAC)
- **Users**: create, edit, and delete accounts, upload avatars, and assign multiple roles. New users receive a welcome email from a background queue.
- **Roles**: create and edit roles with a grouped permission picker (`posts.*`, `users.*`, …).
- **Permissions**: manage fine-grained abilities, grouped by resource.
- Every action is enforced on the server by typed Rust policies, not just hidden in the UI.

| Role   | What it can do |
| ------ | -------------- |
| Admin  | Everything |
| Editor | View, create, edit any post, publish |
| Author | Create, edit, and delete their own posts |
| Reader | Read published posts |

### Sign-in security (Settings → Sign-in security)
Admins turn each policy on or off for the whole workspace:

- **Force password change**: everyone must choose a new password every **30 / 60 / 90 / 180 days** (90 recommended). Users with an expired password are sent to a "Time for a new password" screen and can't use the app until they change it. Reusing the current password is rejected.
- **Two-factor authentication (email)**: after a correct password, a **6-digit code** is emailed to the user.
  - Codes expire after **10 minutes** and are stored only as a bcrypt hash.
  - **5 wrong codes** end the attempt and require a fresh sign-in.
  - Resending is limited to 3 times per 10 minutes.
- **Trusted devices**: after entering a code, users can tick **"Trust this device"** to skip the code on that browser for **7 / 14 / 30 days** (admin's choice, or off).
  - Devices are listed under **My Profile → Trusted devices** with their IP, last use, and expiry, and each can be revoked.
  - Changing a password revokes every trusted device.

### Workspace settings
- Application name and logo upload.
- **Brand color** (8 options) that recolors the whole app: buttons, active navigation, links, charts. A live preview shows the change before you save.
- Light / dark / system appearance, saved per device.

### Profile
- Profile card with avatar, roles, and stats.
- Update name, email, and photo; change password.
- Trusted devices list and granted-permissions overview.

### Payments (SSLCommerz)
- A **Make a Payment** page: amount with quick picks, purpose, and billing contact, with a live summary card.
- Pay with Visa, Mastercard, Amex, bKash, Nagad, Rocket, Upay, or internet banking on SSLCommerz's hosted checkout.
- Every payment is confirmed server to server with SSLCommerz's Validation API before it counts as paid. Amount, currency, and transaction ID must match.
- Receipt page with live status, printable receipt, receipt email, and in-app notification.
- Payment history with totals; users with the `payments.manage` permission (and admins) see everyone's payments and gateway details.
- High-risk or mismatched payments are held **Under review** instead of being marked paid.
- A scheduled reconciliation task settles payments whose return or IPN was lost.

### Password expiry reminders (scheduled)
- Every day at 09:00 Bangladesh time (03:00 UTC), a scheduled task emails every user whose password expires within **15 days**.
- Each user gets one reminder per password, plus an in-app notification linking to their profile. Changing the password starts a new cycle.
- Runs only while **Password expiry** is enabled in Settings, and follows its rotation period (90 days = every 3 months).
- Run it by hand any time with `cargo run -- passwords:remind`.

### REST API (mobile apps and other services)
- Token login with `POST /api/login`, which returns a Bearer token valid for 30 days.
- Follows the same sign-in security policies as the web: an emailed 2FA code when 2FA is on, and a forced password change when the password has expired.
- View and update your profile, change your password, and log out (which revokes the token).
- See [REST API](#rest-api) for every endpoint with examples.

### Notifications
- In-app notification bell with unread badge, mark as read, mark all as read, and delete.

### UI and UX
- Dark sidebar with brand-color glow, sticky frosted header, breadcrumbs.
- Fully responsive (mobile sidebar), complete dark mode.
- Split-screen sign-in pages that fit on one screen without scrolling.
- Toast messages, confirmation dialogs, empty states, and loading states.

---

## Tech stack

| Layer      | Technology |
| ---------- | ---------- |
| Backend    | Rust, [Laravel for Rust](https://laravel.com/rust/docs) 0.1 (routing, ORM, migrations, queues, mail, sessions) |
| Frontend   | React 19, TypeScript, [Inertia.js](https://inertiajs.com) v3, [Flux for React](https://fluxui.dev/react) |
| Styling    | Tailwind CSS v4 |
| Build tool | Vite Plus |
| Database   | MySQL, PostgreSQL, or SQLite |
| Tests      | `cargo test` with HTTP feature tests (SQLite) |

---

## Requirements

- **Rust** 1.99 or newer: install from <https://rustup.rs>.
- **Node.js** 22.18+ or 24.11+ (with npm).
- **A database**: MySQL 8, PostgreSQL, or SQLite.

### How commands work

Every command in this README (`serve`, `migrate`, `db:seed`, `queue:work`, …) is built into this app and runs through **Cargo**:

```shell
cargo run -- <command>        # e.g. cargo run -- migrate
```

- `cargo run` compiles the app if the code changed, then runs it. The first run takes a few minutes; later runs are fast.
- The `--` separates Cargo's own options from the arguments passed to the app.
- To skip the compile check, run the already-built binary directly: `./target/debug/laravel-rust-flux-react <command>`.
- **Optional:** the [Laravel CLI](https://laravel.com/rust/docs/installation) is a shortcut, so `laravel migrate` does the same as `cargo run -- migrate`. It isn't needed for this project.

---

## Installation

```shell
# 1. Clone the repository
git clone https://github.com/mueed-sarzil/laravel-rust-admin-.git
cd laravel-rust-admin-

# 2. Install frontend dependencies
npm install

# 3. Create your environment file and application key
cp .env.example .env
cargo run -- key:generate
```

### 4. Configure the database

Edit `.env` and point it at an **existing, empty** database:

```dotenv
# MySQL
DB_CONNECTION=mysql
DATABASE_URL=mysql://[DB_USER]:[DB_PASSWORD]@127.0.0.1:3306/[DB_NAME]

# PostgreSQL
# DB_CONNECTION=postgres
# DATABASE_URL=postgres://[DB_USER]:[DB_PASSWORD]@127.0.0.1/[DB_NAME]

# SQLite (no server needed)
# DB_CONNECTION=sqlite
# DATABASE_URL=sqlite://storage/app/database.sqlite?mode=rwc
```

### 5. Create the tables and demo data

```shell
cargo run -- migrate        # create all tables
cargo run -- db:seed        # roles, permissions, demo users, and a sample post
```

To start over from scratch at any time: `cargo run -- migrate:fresh` then `cargo run -- db:seed`.

### 6. Build the frontend

```shell
npm run build
```

---

## Running the app

### Option A: everything at once (recommended for development)

```shell
npm run dev
```

This starts three processes together and restarts the Rust server automatically when you change a `.rs` file:

- the web server on **http://localhost:8000** (set `SERVER_PORT=8001` in `.env` to change it),
- the **queue worker** (sends welcome emails),
- the **scheduler** (sends password expiry reminders every day),
- the Vite dev server (hot reload for React).

### Option B: run each process yourself

```shell
cargo run -- serve --port 8001     # web server → http://localhost:8001
cargo run -- queue:work            # background jobs (separate terminal)
cargo run -- schedule:work         # scheduled tasks, e.g. password reminders (separate terminal)
npm run dev:vite                   # frontend hot reload (separate terminal), or `npm run build` once
```

> **Port flag:** use `serve --port 8001`. A bare `serve 8001` or `serve -- 8001` will not work.

> **After changing Rust code**, stop the server (`Ctrl+C`) and start it again, unless you're using `npm run dev`, which restarts it for you.

Then open the app in your browser: **http://localhost:8000** with `npm run dev`, or **http://localhost:8001** with the commands above.

---

## Demo accounts

After `cargo run -- db:seed`, these accounts exist. All use the password **`password`**. Change them, or skip seeding, outside local development.

| Role   | Email                | Access |
| ------ | -------------------- | ------ |
| Admin  | `admin@example.com`  | Full access |
| Editor | `editor@example.com` | Edit and publish any post |
| Author | `author@example.com` | Own drafts only |

The login page also has one-click buttons to fill these in.

---

## Configuration

All settings live in `.env`. The most important ones:

| Variable | Purpose |
| -------- | ------- |
| `APP_NAME`, `APP_URL` | App name and public URL. Every email link (password reminders, welcome emails) is built from `APP_URL`, so it must match the address you open in the browser, for example `http://localhost:8001` |
| `APP_KEY` | Encryption key, generated by `cargo run -- key:generate`. Keep it secret. |
| `DB_CONNECTION`, `DATABASE_URL` | Database driver and connection string |
| `SERVER_PORT` | Port for `npm run dev` / `cargo run -- serve` (default `8000`) |
| `SESSION_DRIVER`, `SESSION_LIFETIME` | Session storage (`database` by default) and lifetime in minutes |
| `QUEUE_CONNECTION` | Queue backend (`database` by default) |
| `MAIL_MAILER` | `log` writes emails to the server log; `smtp` sends them |
| `MAIL_HOST`, `MAIL_PORT`, `MAIL_USERNAME`, `MAIL_PASSWORD` | SMTP server settings |
| `MAIL_FROM_ADDRESS`, `MAIL_FROM_NAME` | Sender shown on outgoing email |

### Email (required for two-factor authentication)

For local development, `MAIL_MAILER=log` prints every email, including 2FA codes, to the server output.

To really send email (for example through a test inbox such as Mailtrap, or your company SMTP server):

```dotenv
MAIL_MAILER=smtp
MAIL_HOST=[SMTP_HOST]
MAIL_PORT=[SMTP_PORT]
MAIL_USERNAME=[SMTP_USERNAME]
MAIL_PASSWORD=[SMTP_PASSWORD]
MAIL_FROM_ADDRESS=no-reply@yourdomain.com
```

> ⚠️ **Turn on two-factor authentication only after email delivery works.** If codes can't be delivered, nobody can sign in, including administrators.

---

## Payments (SSLCommerz)

Payments use **SSLCommerz hosted checkout**: customers enter card or wallet details on SSLCommerz's PCI-DSS certified page, so card data never touches this app.

### Setup

1. Create a sandbox store at <https://developer.sslcommerz.com/registration/>. SSLCommerz emails you a Store ID and Store Password.
2. Add them to `.env` (never commit them):

   ```env
   SSLCOMMERZ_STORE_ID=[YOUR_STORE_ID]
   SSLCOMMERZ_STORE_PASSWORD=[YOUR_STORE_PASSWORD]
   SSLCOMMERZ_SANDBOX=true
   ```

3. Make sure `APP_URL` is the address you open the app at (SSLCommerz sends customers back to `APP_URL`).
4. Run `cargo run -- migrate`, restart the server, and open **Payments → New payment**.

Until both credentials are set, the pay page shows "Online payments aren't set up yet".

### How a payment flows

```
Pay page ──POST /payments──▶ app creates a pending payment and opens an SSLCommerz session
        ◀── redirect ─────── customer pays on SSLCommerz (card / bKash / Nagad / bank)
SSLCommerz ──POST /api/payments/sslcommerz/return──▶ app checks val_id with the Validation API
                                                     ──▶ receipt page /payments/{id}
SSLCommerz ──POST /api/payments/sslcommerz/ipn─────▶ same check, server to server (works even if the customer closes the tab)
Scheduler ──payments:reconcile (every 15 min)──────▶ asks SSLCommerz about payments still pending
```

| Status | Meaning |
| ------ | ------- |
| Processing | Waiting for SSLCommerz to confirm |
| Paid | Confirmed by the Validation API, amount and currency match |
| Under review | Money taken, but SSLCommerz flagged it as risky or it didn't match the order. Check it in the SSLCommerz merchant panel |
| Failed | Declined, errored, or abandoned for more than a day |
| Cancelled | The customer cancelled at checkout |

### Testing locally

- In the sandbox, use the test cards and wallets listed in the SSLCommerz developer docs. No real money moves.
- Returning from checkout works on `localhost`, because your own browser makes that request.
- The **IPN** is sent by SSLCommerz's servers, so they can't reach `localhost`. To test it, expose the app with a tunnel (for example `ngrok http 8001`), set `APP_URL` to the tunnel URL, and restart. Without the IPN, the reconciliation task still settles payments within 15 minutes.

### Going live checklist

- [ ] SSLCommerz has approved your live store; set the live credentials and `SSLCOMMERZ_SANDBOX=false`.
- [ ] `APP_URL` is your public **HTTPS** domain, and the IPN URL `https://[YOUR_DOMAIN]/api/payments/sslcommerz/ipn` is set in the SSLCommerz merchant panel.
- [ ] The scheduler runs (`schedule:run` in cron), so reconciliation and reminders work.
- [ ] Payment records are kept, not deleted. Deleting a user keeps their payments, so you still have records for audits and for Bangladesh Bank and bank reconciliation.
- [ ] Only people who need it have the `payments.manage` permission.
- [ ] Your refund and complaint process follows Bangladesh Bank's payment system and customer protection guidelines.

### Security notes for payments

- **Card data:** never collected, sent, or stored here. Only SSLCommerz's own reference fields are saved: transaction ID, validation ID, bank reference, and payment method name. Masked card numbers that SSLCommerz posts back are ignored.
- **Trust:** a "success" posted by the browser is never trusted on its own. Only the server-to-server Validation API can mark a payment paid, and the amount, currency and transaction ID must match.
- **Idempotent:** the customer return, the IPN and reconciliation can all arrive for one payment; it is settled once, and one receipt is sent.
- **Safe redirects:** customers are only ever sent to an `https://*.sslcommerz.com` address.
- **Amounts:** stored in paisa (whole numbers), never floating point.
- **Rate limits:** each user can start at most 5 payments a minute.
- **Customer data:** phone and address are only passed to SSLCommerz and are never stored here.

---

## REST API

A JSON API for mobile apps, scripts, and other services. Every endpoint lives under `/api`, and clients authenticate with a **Bearer token**.

- Send `Accept: application/json` and `Content-Type: application/json` on every request.
- Tokens last **30 days**. Only a SHA-256 hash of each token is stored, so the plain token is shown once, at login. Store it securely on the client (for example, iOS Keychain or Android Keystore), never in plain storage or logs.
- Changing your password anywhere (web or API) revokes your other tokens.

### Endpoints

| Method | Endpoint | Auth | What it does |
| ------ | -------- | ---- | ------------ |
| `POST` | `/api/login` | — | Log in with email and password. Returns a token, or a 2FA challenge when 2FA is on |
| `POST` | `/api/login/two-factor` | — | Exchange the 2FA challenge plus the emailed 6-digit code for a token |
| `GET` | `/api/user` | Bearer | The signed-in user's profile, roles, and permissions |
| `PUT` | `/api/user` | Bearer | Update name, email, or avatar |
| `PUT` | `/api/user/password` | Bearer | Change password (keeps this token, revokes the others) |
| `POST` | `/api/logout` | Bearer | Revoke the current token |
| `GET` | `/api/version` | — | Framework version (health check) |

### 1. Log in

```bash
curl -X POST http://localhost:8001/api/login \
  -H "Accept: application/json" -H "Content-Type: application/json" \
  -d '{"email": "[EMAIL]", "password": "[PASSWORD]", "device_name": "My iPhone"}'
```

`device_name` is optional and labels the token. When 2FA is **off**, the response is `200 OK`:

```json
{
  "token_type": "Bearer",
  "access_token": "[ACCESS_TOKEN]",
  "expires_at": "2027-01-01T09:35:02Z",
  "password_expired": false,
  "user": { "id": 3, "name": "Author User", "email": "author@example.com", "roles": ["author"], "...": "..." }
}
```

### 2. Two-factor step (only when 2FA is on)

When 2FA is **on**, login responds `202 Accepted` and emails a 6-digit code instead of issuing a token:

```json
{ "two_factor_required": true, "challenge": "[CHALLENGE]", "email": "au•••@example.com", "expires_in": 600 }
```

Send the challenge back with the code from the email:

```bash
curl -X POST http://localhost:8001/api/login/two-factor \
  -H "Accept: application/json" -H "Content-Type: application/json" \
  -d '{"challenge": "[CHALLENGE]", "code": "[6_DIGIT_CODE]"}'
```

The response has the same shape as a normal login. The challenge expires after 10 minutes, works only once, and is cancelled after 5 wrong codes. When that happens, log in again.

### 3. Get your profile

```bash
curl http://localhost:8001/api/user \
  -H "Accept: application/json" -H "Authorization: Bearer [ACCESS_TOKEN]"
```

```json
{
  "data": {
    "id": 3,
    "name": "Author User",
    "email": "author@example.com",
    "avatar": null,
    "email_verified_at": "2026-12-02T06:18:31Z",
    "roles": ["author"],
    "permissions": ["posts.create", "posts.delete_own", "posts.edit_own", "posts.view"],
    "posts_count": 1,
    "password_expires_at": null,
    "created_at": "2026-12-02T06:18:31Z",
    "updated_at": "2026-12-02T06:18:31Z"
  }
}
```

`password_expires_at` is `null` when password expiry is turned off in Settings.

### 4. Update your profile

```bash
curl -X PUT http://localhost:8001/api/user \
  -H "Accept: application/json" -H "Content-Type: application/json" \
  -H "Authorization: Bearer [ACCESS_TOKEN]" \
  -d '{"name": "New Name", "email": "new@example.com"}'
```

To upload a photo, send `multipart/form-data` with an `avatar` image (max 2 MB). To remove the photo, send `"remove_avatar": true`. Returns the updated profile.

### 5. Change your password

```bash
curl -X PUT http://localhost:8001/api/user/password \
  -H "Accept: application/json" -H "Content-Type: application/json" \
  -H "Authorization: Bearer [ACCESS_TOKEN]" \
  -d '{"current_password": "[CURRENT_PASSWORD]", "password": "[NEW_PASSWORD]", "password_confirmation": "[NEW_PASSWORD]"}'
```

### 6. Log out

```bash
curl -X POST http://localhost:8001/api/logout -H "Authorization: Bearer [ACCESS_TOKEN]"
```

Returns `204 No Content`, and the token stops working immediately.

### Errors

| Status | When | Body |
| ------ | ---- | ---- |
| `401` | Missing, wrong, expired, or revoked token | `{"message": "…"}` |
| `403` | Password expired: only `PUT /api/user/password` and `POST /api/logout` still work | `{"code": "password_expired", "message": "…"}` |
| `422` | Validation failed or wrong credentials or code | `{"message": "…", "errors": {"email": ["…"]}}` |
| `429` | Too many login attempts (5 per minute per email and IP) | `{"message": "…"}` |

---

## Useful commands

Every app command works two ways. Use whichever you have installed; both do exactly the same thing.

- **Cargo** works out of the box with Rust installed.
- **Laravel CLI** is an optional shortcut (see [How commands work](#how-commands-work)).

### Server and background jobs

| Cargo | Laravel CLI | What it does |
| ----- | ----------- | ------------ |
| `cargo run -- serve --port 8001` | `laravel serve --port 8001` | Start the web server on port 8001 |
| `cargo run -- serve --host 0.0.0.0 --port 8001` | `laravel serve --host 0.0.0.0 --port 8001` | Start the server reachable from other machines |
| `cargo run -- queue:work` | `laravel queue:work` | Process background jobs (welcome emails) |
| `cargo run -- queue:failed` | `laravel queue:failed` | List failed jobs |
| `cargo run -- queue:retry` | `laravel queue:retry` | Retry failed jobs |
| `cargo run -- queue:restart` | `laravel queue:restart` | Restart queue workers after a deploy |

### Scheduler

| Cargo | Laravel CLI | What it does |
| ----- | ----------- | ------------ |
| `cargo run -- schedule:work` | `laravel schedule:work` | Run the scheduler locally (checks every minute, keep it open) |
| `cargo run -- schedule:list` | `laravel schedule:list` | Show scheduled tasks and their next run time (UTC) |
| `cargo run -- schedule:run` | `laravel schedule:run` | Run the tasks due this minute once (what cron calls in production) |
| `cargo run -- passwords:remind` | `laravel passwords:remind` | Send password expiry reminders now (15 days before expiry) |
| `cargo run -- payments:reconcile` | `laravel payments:reconcile` | Check pending payments with SSLCommerz now (runs every 15 minutes) |
| `cargo run -- passwords:remind --preview admin@example.com` | `laravel passwords:remind --preview admin@example.com` | Send a sample reminder to one user (changes nothing) |

In production, don't keep `schedule:work` open. Add a single cron entry that runs the compiled binary every minute instead:

```cron
* * * * * cd /path/to/app && ./target/release/laravel-rust-flux-react schedule:run >> /dev/null 2>&1
```

### Database

| Cargo | Laravel CLI | What it does |
| ----- | ----------- | ------------ |
| `cargo run -- migrate` | `laravel migrate` | Run pending database migrations |
| `cargo run -- migrate:status` | `laravel migrate:status` | Show which migrations have run |
| `cargo run -- migrate:fresh` | `laravel migrate:fresh` | ⚠️ Drop **all** tables and re-run every migration (deletes all data) |
| `cargo run -- db:seed` | `laravel db:seed` | Insert roles, permissions, demo users, and posts |
| `cargo run -- make:migration add_phone_to_users_table` | `laravel make:migration add_phone_to_users_table` | Create a new migration file |

### App maintenance and info

| Cargo | Laravel CLI | What it does |
| ----- | ----------- | ------------ |
| `cargo run -- key:generate` | `laravel key:generate` | Create a new `APP_KEY` in `.env` |
| `cargo run -- cache:clear` | `laravel cache:clear` | Clear the application cache |
| `cargo run -- route:list` | `laravel route:list` | List every route |
| `cargo run -- list` | `laravel list` | Show all available commands |
| `cargo run -- help migrate` | `laravel help migrate` | Show the options for one command |
| `cargo run -- --version` | `laravel --version` | Show the framework version (the CLI prints its own version) |

### Development (all at once)

| Command | What it does |
| ------- | ------------ |
| `npm run dev` | Server + queue worker + scheduler + Vite together, auto-restart on code changes (`laravel dev` starts the same minus the scheduler) |
| `npm run dev:server` | Only the web server, with auto-restart |
| `npm run dev:queue` | Only the queue worker, with auto-restart |
| `npm run dev:schedule` | Only the scheduler, with auto-restart |
| `npm run dev:vite` | Only the Vite frontend dev server (hot reload) |

### Building

| Command | What it does |
| ------- | ------------ |
| `cargo build` | Compile the app (debug) into `target/debug/` |
| `cargo build --release` | Compile an optimized production binary into `target/release/` |
| `./target/release/laravel-rust-flux-react serve --port 8001` | Run the production binary directly (no Cargo needed on the server) |
| `npm run build` | Production build of the frontend into `public/build/` |

---

## Testing and code quality

```shell
cargo test                    # run all backend feature tests (uses a throwaway SQLite database)
cargo test account_security   # only the password-expiry / 2FA / trusted-device tests
cargo test --test api         # only the REST API tests
cargo test --test password_reminders  # only the password reminder tests
cargo clippy --all-targets    # Rust lints
cargo fmt                     # format Rust code

npm run types:check           # TypeScript type check
npm run check                 # frontend lint + format check (npm run check:fix to fix)
```

Test suites in `tests/`:

| File | Covers |
| ---- | ------ |
| `auth.rs` | Login, logout, throttling, password reset, guest redirects |
| `blog_rbac.rs` | Role and permission rules for posts, users, and roles |
| `account_security.rs` | Password expiry, email 2FA, trusted devices, security settings |
| `api.rs` | API login, 2FA challenge, tokens (expiry, logout, revocation), profile, password change |
| `payments.rs` | SSLCommerz checkout, validation, forged/mismatched/risky payments, IPN, reconciliation, access |
| `password_reminders.rs` | Reminder timing (15 days before), once per password, new cycle after a change, preview |
| `welcome.rs` | Home page shows the sign-in page |

---

## Project structure

```
├── database/
│   ├── migrations/          # SQL schema migrations (users, roles, posts, settings, trusted devices, …)
│   └── seeders/             # Demo roles, permissions, users, and posts
├── resources/
│   ├── css/app.css          # Tailwind v4 theme, brand-color (accent) system
│   ├── js/
│   │   ├── components/      # Shared UI: Page (headers, panels, stat cards), DataTable, RichTextEditor, …
│   │   ├── layouts/         # AppLayout (sidebar + header) and AuthLayout (sign-in pages)
│   │   ├── pages/           # Inertia pages: Dashboard, Posts, Users, Roles, Permissions, Settings, Profile, auth/
│   │   └── types/           # Shared TypeScript types
│   └── views/app.html       # Root HTML template
├── src/
│   ├── actions/             # Domain logic: two-factor challenge, password reminders, payments, SSLCommerz client
│   ├── console/             # Console commands and the task schedule
│   ├── app.rs               # App configuration: routes, middleware, auth, mail
│   ├── http/
│   │   ├── guards.rs        # Bearer-token guard for the API
│   │   ├── handlers/        # Request handlers (one module per resource; auth/ for sign-in flows, api/ for the REST API)
│   │   └── middleware/      # Inertia shared props, password-expiry enforcement (web and API)
│   ├── jobs/                # Queued jobs (welcome email)
│   ├── mail/                # Email templates and the SMTP transport
│   ├── models/              # Database models and their policies (User, Post, Payment, Role, Permission, Setting, TrustedDevice, ApiToken, …)
│   └── routes/              # web.rs (pages) and api.rs (REST API)
└── tests/                   # Feature tests
```

---

## Security notes

- **Secrets:** never commit `.env`; it holds your `APP_KEY`, database password, and mail credentials. It is already in `.gitignore`, along with `public/uploads/`.
- **Passwords:** stored as bcrypt hashes. Changing a password signs the user out of other sessions and revokes their trusted devices.
- **Sessions and cookies:** cookies are encrypted and signed, and the trusted-device cookie is `HttpOnly`. Only a hash of its token is stored in the database.
- **API tokens:** 64 random characters, stored only as SHA-256 hashes, expire after 30 days, and are revoked on logout or any password change. API login applies the same 2FA and password-expiry policies as the web, and unknown emails take as long to reject as wrong passwords, so the API can't be used to find which emails are registered.
- **Brute-force protection:** login is limited to 5 attempts per minute per email and IP; 2FA codes allow 5 attempts.
- **Before going to production:**
  - Use HTTPS, set `APP_ENV=production` and `APP_DEBUG=false`, and use a real `MAIL_MAILER` (never `log`, which writes codes into logs).
  - Use an SMTP server that supports TLS. The bundled SMTP transport does not use TLS, so it suits local or test inboxes only.
  - Change or remove the demo accounts.
  - Serve the API over HTTPS only; a Bearer token sent over plain HTTP can be stolen. Limit CORS `paths`/origins to your own apps if browsers call the API.
  - For payment-industry (PCI-DSS) environments, consider a stronger password rule (12+ characters with letters and numbers) and password-history checks.

---

## Troubleshooting

| Problem | Fix |
| ------- | --- |
| `ERR_TOO_MANY_REDIRECTS` after login | Restart the server so it runs the latest build. |
| Changes to Rust code don't show up | Stop the server (`Ctrl+C`) and start it again, or use `npm run dev`. |
| Frontend changes don't show up / Vite manifest error | Run `npm run build`, or keep `npm run dev` running. |
| `serve 8001` doesn't work | Use `cargo run -- serve --port 8001`. |
| 2FA code never arrives | Check `MAIL_*` settings; with `MAIL_MAILER=log` the code is printed in the server output. |
| Locked out because email isn't working | Turn 2FA off directly in the database (see below). |
| Welcome emails aren't sent | Make sure a queue worker is running (`cargo run -- queue:work` or `npm run dev`). |
| Password reminder emails aren't sent | Make sure the scheduler is running (`cargo run -- schedule:work` or `npm run dev`), and **Password expiry** is on in Settings. Test with `cargo run -- passwords:remind --preview [EMAIL]`. |
| Pay page says payments aren't set up | Set `SSLCOMMERZ_STORE_ID` and `SSLCOMMERZ_STORE_PASSWORD` in `.env` and restart the server. |
| Payment stays "Processing" | The IPN can't reach `localhost`; the scheduler settles it within 15 minutes, or run `cargo run -- payments:reconcile`. |
| A button in an email opens a blank page | `APP_URL` in `.env` is wrong (for example a typo in the port). Set it to the address the app runs on and restart the server. |
| API returns `401` | The token is missing, expired (30 days), revoked by logout or a password change, or the `Authorization: Bearer` header is malformed. Log in again. |
| API returns `403` with `password_expired` | Change the password with `PUT /api/user/password`. |

**Turning off 2FA from the database** (if email delivery breaks and nobody can sign in):

```sql
UPDATE settings SET value = '0' WHERE `key` = 'two_factor_enabled';
```

---

## License

MIT
