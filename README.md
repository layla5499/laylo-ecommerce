# LAYLA E-Commerce

A full-stack online store with a customer storefront, a customer account area and an admin dashboard.

| Layer | Stack |
|---|---|
| Frontend (`frontend/`) | React 18, Vite, Tailwind CSS, React Router, Zustand, React Hook Form + Zod, Framer Motion, Recharts |
| Backend (`backend/`) | Node.js, Express 5, Prisma ORM, PostgreSQL, JWT in HTTP-only cookies, Zod validation |
| Payments | Stripe (test mode, PaymentIntents and webhooks) and Cash on Delivery |
| Media / email | Cloudinary (optional, falls back to a local `backend/uploads` folder) and SMTP (optional, falls back to console logging) |

---

## 1. Quick start (local development)

Requirements: Node.js 20+ and npm. You do not need a PostgreSQL install, because the project ships an embedded PostgreSQL for development.

```bash
npm install                       # installs both workspaces
cp .env.example backend/.env      # then fill in the values (see section 3)
npm run db:start                  # terminal 1: embedded PostgreSQL on localhost:5433 (leave running)
npm run db:setup                  # terminal 2: apply migrations and load the demo data
npm run dev                       # API on http://localhost:5000, store on http://localhost:5173
```

Open http://localhost:5173. Vite proxies `/api` and `/uploads` to the API, so cookies stay same-origin.

The embedded database keeps its data in `backend/.pgdata/`, which is git-ignored. To start fresh, stop `db:start`, delete that folder and run `db:start` and `db:setup` again. To use your own PostgreSQL server instead, skip `db:start` and point `DATABASE_URL` at it.

### Demo accounts

`npm run db:seed` creates these accounts. Their passwords come from your `backend/.env` and are never shown on the website.

| Role | Email | Password variable |
|---|---|---|
| Admin | value of `SEED_ADMIN_EMAIL` (e.g. `admin@layla.local`) | `SEED_ADMIN_PASSWORD` |
| Customers | `amina@example.com`, `daniel@example.com`, `sofia@example.com`, … (8 in total) | `SEED_CUSTOMER_PASSWORD` |

The seed also creates:
- 35 products in 6 categories, from 8 brands
- product reviews and wishlists
- 48 historical orders spread over the last 12 months
- coupons: `WELCOME10`, `SAVE20` (orders over $150), `FLASH25`, plus an inactive `SUMMER15` for testing

> **Warning:** the seed **deletes all existing data** first. It refuses to run when `NODE_ENV=production` unless you set `ALLOW_PRODUCTION_SEED=true`.

### Windows note: "'node' is not recognized" during npm scripts

On this machine, the Windows `Path` variable contains a stray double quote after the entry
`C:\Program Files\Common Files\Oracle\Java\javapath`. The quote breaks `cmd.exe`, which npm uses to run scripts. To fix it:

1. Open *Start → "Edit the system environment variables" → Environment Variables*.
2. Under *System variables*, select `Path` and click *Edit*.
3. Find the Oracle `javapath` entry and remove the extra `"`.
4. Restart VS Code and any open terminals.

---

## 2. Scripts

Run these from the project root:

| Command | What it does |
|---|---|
| `npm run db:start` | Start the embedded development PostgreSQL (port 5433) |
| `npm run db:setup` | `prisma migrate deploy` followed by the seed |
| `npm run dev` | Start the API (auto-restarts on source changes) and the Vite dev server |
| `npm run build` | Build the frontend into `frontend/dist` |
| `npm start` | Start the API in production mode |
| `npm test` | Run the backend and frontend test suites |

Backend-only scripts (`npm run <script> -w backend`):

| Script | What it does |
|---|---|
| `db:migrate` | Apply migrations (safe for production) |
| `db:migrate:dev` | Create a new migration after editing `prisma/schema.prisma` |
| `db:seed` | Reset the data and load the demo data |
| `db:studio` | Open Prisma Studio to browse the data |
| `create-admin` | Create or promote an admin: `ADMIN_EMAIL=… ADMIN_PASSWORD=… npm run create-admin -w backend` (password must be 12+ characters) |
| `admin:reset-password` | Set a new password for an existing admin at a hidden prompt (nothing is echoed, stored in a file or kept in shell history; other sessions are signed out). Easiest from `backend/`: `node scripts/reset-admin-password.js [email]` |

---

## 3. Configuration

All variables are documented in [`.env.example`](.env.example). The backend reads `backend/.env`. Never commit real values: every `.env` file is git-ignored.

| Variable | Notes |
|---|---|
| `DATABASE_URL` | PostgreSQL connection string (embedded DB: `postgresql://postgres:<EMBEDDED_PG_PASSWORD>@localhost:5433/layla_ecommerce?schema=public`) |
| `JWT_SECRET` | Long random string (32+ characters). Changing it logs everyone out. |
| `CLIENT_URL` / `CORS_ORIGINS` | Storefront origin(s) allowed to call the API |
| `COOKIE_SECURE`, `COOKIE_SAMESITE`, `TRUST_PROXY` | For production behind HTTPS: `true`, `lax`, `1` |
| `SERVE_FRONTEND` | `true` makes the API also serve `frontend/dist` (single-service deploy) |
| `STRIPE_*` | Leave empty to disable card payments. Cash on Delivery still works. |
| `CLOUDINARY_*` | Leave empty to store uploads in `backend/uploads` |
| `SMTP_*`, `MAIL_FROM` | Leave empty to print emails (order confirmations, password resets) to the API console |

You can generate a random secret with:
`node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`

### Stripe (test mode)

1. Copy your **test** keys from the Stripe dashboard into `STRIPE_SECRET_KEY` and `STRIPE_PUBLISHABLE_KEY`.
2. Forward webhooks locally with the Stripe CLI:
   `stripe listen --forward-to localhost:5000/api/payments/webhook/stripe`
   Then copy the `whsec_…` value it prints into `STRIPE_WEBHOOK_SECRET`.
3. Restart the API. Card payment then appears at checkout. Use test card `4242 4242 4242 4242` with any future date and any CVC.

**Card payments have not been verified end to end in this project yet, because no Stripe keys were configured during development.** Until they are, the checkout correctly reports card payments as unavailable.

---

## 4. Testing

```bash
npm test
```

- **Backend** (Vitest + Supertest; 30 tests). Covers pricing, auth, CSRF, RBAC, catalogue, cart, checkout, coupons, oversell protection, cancellation and stock restore, order privacy, admin CRUD and the dashboard. The suite uses a separate `layla_ecommerce_test` database, which it creates, migrates and truncates automatically. It refuses to touch any database whose name does not end in `_test`. The embedded DB (or your PostgreSQL server) must be running.
- **Frontend** (Vitest + Testing Library). Covers formatting helpers and UI components.
- **Production-mode check.** Build with `npm run build`, then start the API the way Railway will run it (`NODE_ENV=production SERVE_FRONTEND=true PORT=4000 CLIENT_URL=http://localhost:4000 npm start`) and open http://localhost:4000.
- **Live page smoke test** (optional). Renders every storefront, account and admin page against the running dev servers and fails on any crash or React error. Start `npm run dev` first, then from `frontend/` run (bash):
  ```bash
  RUN_E2E=1 E2E_ADMIN_PASSWORD=<admin pw> E2E_CUSTOMER_PASSWORD=<customer pw> npx vitest run tests/e2e
  ```

---

## 5. Project structure

```
backend/
  prisma/            schema.prisma, migrations, seed.js, seed-data.js
  scripts/           embedded-db.js, create-admin.js
  src/
    config/          env validation (Zod), Prisma client
    middleware/      auth (JWT cookie + roles), csrf, validate, rate limits, uploads, errors
    services/        pricing, orders, payments (Stripe/COD), storage, email, settings
    controllers/     auth, account, products, catalog, reviews, cart, orders, payments, store, admin
    routes/          all REST routes (admin routes behind requireAdmin)
    validators/      Zod request schemas
  tests/             Vitest + Supertest
frontend/
  src/
    pages/           storefront, account/, admin/
    components/      UI kit, header/footer, product card, Stripe form
    layouts/         Main, Account, Admin
    store/           Zustand stores (auth, cart, wishlist, theme/settings)
    services/api.js  Axios client (cookies + CSRF header)
  vercel.json        Vercel rewrites that proxy /api to the backend
Dockerfile           production image (API + built storefront)
railway.json         Railway build/health-check settings
```

### Security design (summary)

- Passwords are hashed with bcrypt (cost 12).
- The JWT lives in an HttpOnly, SameSite cookie. Tokens can be revoked: password changes and logout-everywhere bump `tokenVersion`.
- CSRF uses a double-submit token on every state-changing request.
- Role checks happen on the server for every admin route.
- All input is validated with Zod.
- Helmet sets security headers. CORS uses an allowlist. Rate limits apply to auth, contact and global traffic.
- Prices, discounts, shipping and tax are always recalculated on the server. Card numbers never touch this server, because Stripe Elements handles them.
- Stock is reserved atomically, so stock can never be oversold. Stock is restored exactly once on cancellation.
- Stripe webhooks are signature-verified and idempotent.
- Uploaded files are checked by their real image bytes, not just the MIME type.

---

## 6. Deploying without GitHub: Railway (one web service) + Neon PostgreSQL

The whole site runs as **one Railway web service**. The Express API also serves the React production build (`SERVE_FRONTEND=true`), so the storefront, admin and `/api` share one URL and the session cookie stays first-party. `railway up` uploads this local folder straight to Railway, which builds the root `Dockerfile`. **No GitHub repository, remote or Action is involved.**

> **Status:** prepared, **not deployed**. `Dockerfile`, `railway.json` and `.railwayignore` are ready. Docker is not installed on this machine, so the image itself has only been checked indirectly: the same production mode was run locally and passed the full flow test (see section 4).

Prepared files:

| File | Purpose |
|---|---|
| `Dockerfile` | Builds the frontend, generates Prisma, then at start runs `prisma migrate deploy` and starts Node |
| `railway.json` | Tells Railway to use the Dockerfile, health-check `/api/health`, and restart on failure |
| `.railwayignore` | Keeps `.env` files, `node_modules`, the local database (`backend/.pgdata`) and uploads out of the upload |

### 6.1 Create the Neon database

1. Create a project at neon.tech (the free tier is enough to start).
2. Copy the **direct** (non-pooled) connection string. Its host has no `-pooler` in the name. Make sure it ends with `?sslmode=require`. Prisma migrations need the direct connection.

### 6.2 Deploy with the Railway CLI

```bash
npm i -g @railway/cli        # or prefix each command with: npx @railway/cli
railway login
railway init                 # creates an empty project; choose "Empty project"
railway up --detach          # uploads this folder; Railway builds the Dockerfile
railway domain               # generates the public https://<name>.up.railway.app URL
```

Then set the variables (Railway dashboard → service → *Variables*, or `railway variables --set "KEY=value"`):

| Variable | Value |
|---|---|
| `DATABASE_URL` | Neon direct connection string (with `sslmode=require`) |
| `JWT_SECRET` | New random 48+ character secret (not the local one) |
| `CLIENT_URL` | `https://<name>.up.railway.app` |
| `COOKIE_SECURE` | `true` |
| `TRUST_PROXY` | `1` |
| `NODE_ENV`, `SERVE_FRONTEND`, `PORT` | Already set by the Dockerfile and Railway. Leave them unset. |
| `CLOUDINARY_*`, `SMTP_*`, `STRIPE_*` | Optional. See the checklist below. |

Changing variables triggers a redeploy. On every start the container applies pending migrations automatically.

### 6.3 First data

- **Real admin only:** `railway run` executes locally with the Railway variables, so run
  `railway run npm run create-admin -w backend` with `ADMIN_EMAIL` and `ADMIN_PASSWORD` set in your shell.
- **Demo catalogue (optional):** the seed wipes the database, so it is blocked in production unless you opt in:
  `railway run --service <service> sh -c "cd backend && ALLOW_PRODUCTION_SEED=true SEED_ADMIN_PASSWORD=... SEED_CUSTOMER_PASSWORD=... node prisma/seed.js"`.
  Choose new, strong passwords for the live site.

### 6.4 Redeploying

Run `railway up --detach` again from this folder. `railway logs` shows the output.

### Production checklist

- [ ] `COOKIE_SECURE=true`, `TRUST_PROXY=1`, a strong unique `JWT_SECRET`, `CLIENT_URL` = the Railway URL (or your custom domain)
- [ ] **Images:** Railway's disk is replaced on every deploy, so admin uploads saved locally would disappear. Configure Cloudinary (`CLOUDINARY_*`). The seeded product photos are external Unsplash URLs and are unaffected.
- [ ] **Email:** configure SMTP so password-reset and order emails are actually sent. Without it they are only written to the Railway logs.
- [ ] **Stripe:** set the test keys, then add a webhook endpoint `https://<railway-url>/api/payments/webhook/stripe` in the Stripe dashboard (events `payment_intent.succeeded` and `payment_intent.payment_failed`) and put its signing secret in `STRIPE_WEBHOOK_SECRET`. Verify a test payment before switching to live keys.
- [ ] Replace the **sample** policy texts (privacy, terms, shipping, returns) with policies reviewed for your business.
- [ ] Update the store name, contact details and banners in *Admin → Settings*.

### Running on free plans only (checked December 2026, terms can change)

- **Railway:** a new account gets a 30-day trial with a one-time $5 credit. After that, switch to the **Free plan**: $0 per month with $5 of usage, no credit card. The Free plan allows 1 project with up to 3 services, each up to 1 vCPU and 0.5 GB RAM. Container services sleep after 5–10 idle minutes and wake on the next request, so the first visit after a quiet period is slow. A `*.up.railway.app` domain is included. Custom domains need a paid plan. When the $5 is used up, services **stop** until the next cycle. Without a card on file nothing can be charged. **Never add a card or click "Upgrade"**, because that is what enables paid usage.
- **Railway without GitHub:** accounts that do not connect GitHub start on Railway's **Limited Trial**, which restricts outbound network access to "a limited set of ports". Whether the app can reach Neon from there is not documented. Check `/api/health` right after the first deploy (see below).
- **Neon Free:** no credit card. 1 GB storage and 100 compute-hours per project each month. The database suspends after 5 idle minutes. Over the storage limit, writes fail instead of being billed.
- **Uploads:** without Cloudinary, uploaded images are lost on every redeploy. The seeded product photos are external links and are not affected.

**If `/api/health` reports `"database":"down"` on Railway** (outbound connection to Neon blocked), the free fallback is to add Railway's own PostgreSQL to the same project. It is reached over Railway's private network and is included in the Free plan. Then point `DATABASE_URL` at it.

---

## 7. Maintenance tips

- **Schema changes:** edit `backend/prisma/schema.prisma`, run `npm run db:migrate:dev -w backend -- --name <change>`, and deploy the new migration with `db:migrate`.
- **Unpaid card orders:** these are released automatically after 60 minutes, which returns their stock. The sweep runs every 15 minutes inside the API.
- **Money:** all amounts are stored as integer cents. The UI converts them for display only.
