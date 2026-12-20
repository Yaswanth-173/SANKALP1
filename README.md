# Sankalp

**Build Smarter, Live Better.**

Sankalp is a construction management platform that brings homeowners, contractors, supervisors and suppliers onto one system: projects, contractors, tasks, daily progress, budgets and material prices, in place of scattered calls, chats and paper records.

| Layer    | Stack |
|----------|-------|
| Frontend | React 19, Vite 8, Tailwind CSS 4, React Router 7, Axios, framer-motion, Leaflet (JavaScript) |
| Backend  | Node.js 20+, Express 5, Mongoose 9, Zod validation |
| Database | MongoDB Atlas, database `sankalp_dev` |
| Auth     | JWT in an HTTP-only cookie, bcrypt, email OTP (Gmail API / Gmail SMTP / Resend) |
| Files    | Cloudinary |
| Hosting  | Vercel (frontend), Render (backend), Atlas (database) |

The UI is ported from the original Sankalp client (`Yaswanth-173/SANKALP`), with the same pages, layout, colours, fonts, icons, dark/light theme and English/Hindi/Telugu translations. The original PostgreSQL backend was rewritten for MongoDB.

---

## Roles

| Role | How the account is created | Home |
|------|---------------------------|------|
| `customer` (homeowner) | Sign up + email OTP | `/dashboard` |
| `supervisor` | Invited by a homeowner from a project (temporary password is emailed) | `/supervisor` |
| `contractor` | Assigned from the contractor directory to a project (temporary password is emailed) | `/contractor` |
| `admin` | An existing verified account promoted with `npm run make-admin` | `/admin` |

Permissions are enforced on the server. Every project route checks that the user owns the project (homeowner) or is a member of it (supervisor/contractor), and returns 404 otherwise.

---

## Local setup

### Prerequisites
- Node.js **20.11+** and npm
- A MongoDB Atlas cluster whose **Network Access** list includes your current IP

### 1. Backend

```bash
cd backend
npm install
cp .env.example .env          # Windows PowerShell: Copy-Item .env.example .env
```

Fill in `backend/.env`:

| Variable | Notes |
|----------|-------|
| `MONGODB_URI` | Atlas connection string with `/sankalp_dev` as the path. URL-encode special characters in the password. |
| `JWT_SECRET` | 32+ random characters: `node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"` |
| `CLIENT_URL` | Allowed frontend origin(s), comma-separated. Default `http://localhost:5173`. |
| `COOKIE_SAME_SITE` | `lax` (default). See the comment in `.env.example`. |
| `GMAIL_USER` | The Gmail account that sends all Sankalp email (both Gmail options). |
| `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN` | **Gmail API over HTTPS. Required on Render free, which blocks SMTP.** Uses an OAuth client of type "Desktop app"; `npm run gmail:token` fills in the refresh token. |
| `GMAIL_APP_PASSWORD` | Gmail SMTP with a 16-character [App Password](https://myaccount.google.com/apppasswords). Fine locally (port 587). Used only if the Gmail API values are missing. |
| `RESEND_API_KEY`, `EMAIL_FROM` | Email via Resend (takes priority when set). `EMAIL_FROM` must use a domain verified in Resend. |
| `TRUST_PROXY` | Production only: proxy hops in front of the API (default `1`). **Use `4` behind the Vercel rewrite** (Vercel, Cloudflare and Render's load balancer sit in front); with `1` every visitor shares one rate-limit bucket. `loginEvents.forwardedFor` shows the chain. |
| *(no email provider)* | **OTP codes and invite passwords are printed in the backend console (development only).** In production the API refuses to send without a provider. |
| `CLOUDINARY_*` | File uploads. **Until set, upload endpoints answer 503 with a clear message**; everything else works. |

```bash
npm run db:check   # connection, ping, write/read/delete and transaction test
npm run seed       # reference + clearly labelled sample data (safe to re-run)
npm run email:test -- you@example.com   # sends one real email through the configured provider
npm run dev        # http://localhost:5000, restarts on file changes
```

### 2. Frontend

```bash
cd frontend
npm install
npm run dev        # http://localhost:5173
```

The client always calls the relative path `/api/...`. Vite proxies it to `http://localhost:5000`, and in production `frontend/vercel.json` rewrites it to the Render service. That keeps the auth cookie first-party, including on Safari and phones. The frontend needs no environment variables.

### 3. First admin

Sign up normally, verify the email, then:

```bash
cd backend
npm run make-admin -- you@example.com
```

Sign in again and you land on `/admin`.

---

## Deployment

```
Browser ──> Vercel  (frontend/dist, SPA fallback)
              └── /api/*  rewrite ──> Render  (backend, Node 22) ──> MongoDB Atlas
                                                └──> Gmail API (HTTPS)
```

1. **Render: Web Service.** Root Directory `backend`, build `npm install`, start `npm start`, health check path `/api/health`.
   - Environment: `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL` (the Vercel URL), `GMAIL_USER`, `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN`, `TRUST_PROXY=4`.
   - Render sets `PORT` itself.
2. **Atlas.** Network Access must allow `0.0.0.0/0`, because Render has no fixed outbound IP. Use a strong database password.
3. **Vercel.** Root Directory `frontend`, framework Vite, no environment variables. Put the Render URL into the `destination` in `frontend/vercel.json`.
4. Set `CLIENT_URL` on Render to the final `https://<project>.vercel.app` URL. Comma-separate several origins.

Render's free tier sleeps after 15 idle minutes. The first request afterwards takes up to about a minute, and the client waits up to 75 s.

### Scripts

| Location | Command | Purpose |
|----------|---------|---------|
| backend | `npm run dev` / `npm start` | API with / without file watching |
| backend | `npm run db:check` | Atlas connectivity test (cleans up after itself) |
| backend | `npm run db:inspect` | **Read-only** list of every database/collection with counts and a redacted sample |
| backend | `npm run seed` | Load budget categories, material catalog, sample suppliers, sample contractor directory |
| backend | `npm run make-admin -- <email>` | Promote an existing verified account to admin |
| frontend | `npm run dev` / `build` / `preview` | Vite dev server / production build / serve the build |

---

## Sample data policy

`npm run seed` loads data so the directories aren't empty. All of it is labelled as sample data:

- **Material catalog:** 44 real, common products in 15 categories.
- **57 sample suppliers:** generic names ("Sample Cement Store - Hyderabad"), city-centre location only, and:
  - no address, phone number or rating
  - stock shown as "Stock not reported", delivery not offered
  - prices stored as `source: sample`, `verified: false` and shown as "Sample price - not live"
  - can't be reviewed, and can never be marked verified
- **Contractor directory:** 51 sample companies with 357 sample team members. The original CSV's ratings are not imported, so the UI shows "No ratings yet" and a sample-data notice.

Real data comes from people: homeowners' projects, and suppliers who register. Registered suppliers stay hidden from search until an admin verifies them. Ratings come only from real customer reviews.

---

## API reference

Base path `/api`. Responses: `{ success, message, data, meta? }`; errors: `{ success: false, message, errors?: [{ field, message }] }`.

| Area | Endpoints |
|------|-----------|
| Health | `GET /health` |
| Auth | `POST /auth/register`, `/auth/verify-email`, `/auth/resend-verification`, `/auth/login`, `/auth/logout`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/change-password` · `GET /auth/me` · `PATCH /auth/profile`, `/auth/preferences` |
| Notes | `GET, POST /notes` · `PATCH, DELETE /notes/:id` |
| Calendar | `GET, POST /calendar/events` · `PATCH, DELETE /calendar/events/:id` |
| Deals & messages | `GET, POST /messages/contacts` · `DELETE /messages/contacts/:id` · `GET, POST /messages/contacts/:id/messages` |
| Personal tasks | `GET, POST /tasks` · `PATCH /tasks/:id/status` · `DELETE /tasks/:id` |
| Contractor directory | `GET /contractors` |
| Projects | `GET, POST /projects` · `GET, PUT, DELETE /projects/:id` · `POST /projects/:id/invite-supervisor` · `DELETE /projects/:id/members/:userId` · `GET, POST /projects/:id/contractors` |
| Progress | `GET /projects/:id/progress` · `POST /projects/:id/progress-updates` · `PUT, DELETE /projects/:id/progress-updates/:updateId` |
| Project tasks | `GET /projects/:id/tasks` · `PUT /projects/:id/tasks/:taskId/assign` · `PATCH /projects/:id/tasks/:taskId/progress` · `DELETE /projects/:id/tasks/:taskId` |
| Budget | `GET, PUT /projects/:id/budget` · `GET, POST /projects/:id/expenses` · `PUT, DELETE /projects/:id/expenses/:expenseId` · `GET /budget-categories` (+ admin `POST`, `PUT /:id`, `PATCH /:id/active`, `PATCH /reorder`) |
| Uploads | `POST /projects/:id/files/images` (up to 6 images) · `POST /projects/:id/files/document` (image/PDF), 8 MB each, type checked by content |
| Materials | `GET /materials`, `/materials/categories`, `/materials/search` (geo radius, city/state/pincode, text, category, sort) · `GET /materials/listings/:id/price-history` · `GET, POST /materials/orders` |
| Suppliers | `POST /suppliers/register` · `GET /suppliers/mine`, `/suppliers/mine/materials` · `GET /suppliers/:id`, `/:id/materials`, `/:id/reviews` · `POST /suppliers/:id/reviews` · `POST /supplier-materials`, `/supplier-materials/:id/price` |
| Admin | `GET /admin/stats` (sign-ups, sign-ins, recent and failed logins), `/admin/overview`, `/admin/users` · `PATCH /admin/users/:id/active` · `GET /suppliers/admin/pending?status=` · `PATCH /suppliers/:id/verify`, `/suppliers/:id/disable` |

## Security
- bcrypt-hashed passwords; OTPs stored only as hashes. OTPs expire in 5 minutes, allow 5 attempts, have a 60-second resend cooldown and are single-use. Previous codes are invalidated.
- JWT in an HTTP-only, `Secure` (production) cookie. A password reset, a password change or an admin deactivation revokes old sessions (`tokenVersion`).
- Generic answers for forgot-password and resend, so they don't reveal whether an account exists. Login timing is equalised the same way.
- Zod validation on every input; `$`/dotted/prototype keys stripped; `strictQuery`.
- CORS allow-list, Helmet, rate limits: global; stricter for auth, OTP sending, uploads and orders.
- Per-account limits that hold even if a caller forges its IP: 10 wrong passwords per account per 15 min (a password reset lifts it), 5 code emails per address per 15 min, and 400 code emails a day site-wide (under Gmail's daily cap).
- Orders read prices on the server and decrement tracked stock atomically, so they can't oversell. No payments are taken.

---

## Troubleshooting

- **Atlas: `Could not connect to any servers`.** Your IP isn't allow-listed. Networks that rotate IPs need the whole range (e.g. `203.0.113.0/24`).
- **Port 5173 already in use.** Another Vite app is running. Stop it, or use another port and add it to `CLIENT_URL`.
- **API keeps restarting by itself in `npm run dev`.** OneDrive sync touches files and triggers the file watcher. Use `npm start`, or move the project out of OneDrive (recommended; it also speeds up `npm install`).
