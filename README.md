<p align="center">
  <img src="docs/images/banner.svg" alt="Laravel for Rust Admin: a full-stack admin console and blog" width="100%">
</p>

# Laravel Rust Admin

A full-stack admin console and blog platform built with **[Laravel for Rust](https://laravel.com/rust/docs)** on the backend and **Inertia + React + TypeScript + Tailwind CSS ([Flux for React](https://fluxui.dev/react))** on the frontend.

It ships role-based access control, a blog editor, user management, workspace branding, and sign-in security policies: forced password rotation, email two-factor authentication, and trusted devices.

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Requirements](#requirements)
- [Installation](#installation)
- [Running the app](#running-the-app)
- [Demo accounts](#demo-accounts)
- [Configuration](#configuration)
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
- the Vite dev server (hot reload for React).

### Option B: run each process yourself

```shell
cargo run -- serve --port 8001     # web server → http://localhost:8001
cargo run -- queue:work            # background jobs (separate terminal)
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
| `APP_NAME`, `APP_URL` | App name and public URL (used in email links) |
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
| `npm run dev` (or `laravel dev`) | Server + queue worker + Vite together, auto-restart on code changes |
| `npm run dev:server` | Only the web server, with auto-restart |
| `npm run dev:queue` | Only the queue worker, with auto-restart |
| `npm run dev:vite` | Only the Vite frontend dev server (hot reload) |

### Building

| Command | What it does |
| ------- | ------------ |
| `cargo build` | Compile the app (debug) into `target/debug/` |
| `cargo build --release` | Compile an optimized production binary into `target/release/` |
| `./target/release/laravel-rust-flux-react serve --port 8001` | Run the production binary directly (no Cargo needed on the server) |
| `npm run build` | Production build of the frontend into `public/build/` |

------- | ------------ |
| `cargo run -- serve --port 8001` | Start the web server |
| `cargo run -- queue:work` | Process background jobs (welcome emails) |
| `cargo run -- migrate` | Run pending database migrations |
| `cargo run -- migrate:status` | Show which migrations have run |
| `cargo run -- migrate:fresh` | ⚠️ Drop **all** tables and re-run every migration |
| `cargo run -- db:seed` | Insert roles, permissions, demo users, and posts |
| `cargo run -- route:list` | List every route |
| `cargo run -- key:generate` | Create a new `APP_KEY` |
| `cargo run -- list` | Show all available commands |
| `npm run dev` | Server + queue worker + Vite, with auto-reload |
| `npm run build` | Production build of the frontend |

---

## Testing and code quality

```shell
cargo test                    # run all backend feature tests (uses a throwaway SQLite database)
cargo test account_security   # only the password-expiry / 2FA / trusted-device tests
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
│   ├── actions/             # Reusable domain logic (two-factor challenge)
│   ├── app.rs               # App configuration: routes, middleware, auth, mail
│   ├── http/
│   │   ├── handlers/        # Request handlers (one module per resource; auth/ for sign-in flows)
│   │   └── middleware/      # Inertia shared props, password-expiry enforcement
│   ├── jobs/                # Queued jobs (welcome email)
│   ├── mail/                # Email templates and the SMTP transport
│   ├── models/              # Database models and their policies (User, Post, Role, Permission, Setting, TrustedDevice, …)
│   └── routes/web.rs        # All web routes
└── tests/                   # Feature tests
```

---

## Security notes

- **Secrets:** never commit `.env`; it holds your `APP_KEY`, database password, and mail credentials. It is already in `.gitignore`, along with `public/uploads/`.
- **Passwords:** stored as bcrypt hashes. Changing a password signs the user out of other sessions and revokes their trusted devices.
- **Sessions and cookies:** cookies are encrypted and signed, and the trusted-device cookie is `HttpOnly`. Only a hash of its token is stored in the database.
- **Brute-force protection:** login is limited to 5 attempts per minute per email and IP; 2FA codes allow 5 attempts.
- **Before going to production:**
  - Use HTTPS, set `APP_ENV=production` and `APP_DEBUG=false`, and use a real `MAIL_MAILER` (never `log`, which writes codes into logs).
  - Use an SMTP server that supports TLS. The bundled SMTP transport does not use TLS, so it suits local or test inboxes only.
  - Change or remove the demo accounts.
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

**Turning off 2FA from the database** (if email delivery breaks and nobody can sign in):

```sql
UPDATE settings SET value = '0' WHERE `key` = 'two_factor_enabled';
```

---

## License

MIT
