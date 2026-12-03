# LessTab EMR

A full-stack **clinic management demo**: appointment scheduling, role-based dashboards, patient records, billing with a simulated online-payment flow (UPI / net banking / card with OTP), and admin tools.

> **Demo project.** All data is sample data and payments are simulated, so no real money moves and no real patient data should ever be entered. It was built with AI assistance (Claude) to demonstrate how quickly a working, tested, deployable web application can be produced.

**Live demo:** `https://lesstab.netlify.app` &nbsp;|&nbsp; **API health:** `https://less-tab.onrender.com/api/health`

> The free hosting tier puts the API to sleep when idle, so the first request after a pause can take 10-30 seconds.

---

## Demo accounts

| Role | Email | Password |
|------|-------|----------|
| Super Admin | `admin@lesstab.in` | `Lesstab@123` |
| Doctor (Dr. Ananya Krishnan) | `doctor@lesstab.in` | `Lesstab@123` |
| Receptionist | `reception@lesstab.in` | `Lesstab@123` |
| Doctor (Dr. Rajan Mehta) | `rajan@lesstab.in` | `Rajan@123` |

On the login page choose the matching role card first, then enter the email and password.

**Payment demo:** any UPI ID like `test@upi` works. The OTP is **`123456`** (3 attempts allowed).

---

## Features

### By role

| Feature | Super Admin | Receptionist | Doctor |
|---|:-:|:-:|:-:|
| Dashboard with live statistics | ✅ | ✅ | ✅ |
| View appointment scheduler (calendar + slots) | ✅ | ✅ | ✅ (own only) |
| Book appointments | ✅ | ✅ | - |
| Cancel appointments | ✅ | ✅ | - |
| Check in / mark absent (queue) | - | ✅ | - |
| Start / complete a consultation | - | - | ✅ (own only) |
| Patients list + visit history chart | ✅ | ✅ | ✅ (own only) |
| Billing, invoices and payments | ✅ | ✅ | - |
| Manage doctors (add, mark available/away) | ✅ | - | - |
| Create doctor logins | ✅ | - | - |
| Analytics and reports | ✅ | - | - |
| Change own password | ✅ | ✅ | ✅ |

### Highlights

- **No double-booking.** A database rule guarantees one active appointment per doctor, date and time. Cancelling frees the slot.
- **Bills follow bookings.** Booking creates an invoice automatically (in the same database transaction); cancelling the appointment cancels its unpaid bill.
- **Simulated payment checkout.** Choose UPI, net banking or card, verify a 6-digit OTP (with expiry timer, resend and attempt limit), get a receipt. Built so a real gateway such as Razorpay can replace the demo step (see [Payments](#payments)).
- **Role-based access** is enforced in the API (not only hidden in the menu).
- **Marketing home page** with features, roles, pricing sections and a demo-request form saved to the database.
- **Mobile friendly.** On phones the sidebar becomes a slide-out menu, tables turn into labelled cards, and every page was checked at 390 px width in a real browser for sideways overflow.
- **Fast navigation:** client-side routing with lazy-loaded pages, a Back button on every page and a logo that returns home.

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | React 19, Vite, React Router, Axios, plain CSS (custom design system) |
| Backend | Node.js, Express 5 |
| Database | MySQL (`mysql2`) |
| Auth | JWT (8-hour tokens), bcrypt password hashing |
| Security middleware | Helmet, CORS allow-list, rate limiting |
| Testing | Vitest + Testing Library (end-to-end UI tests against the real API) |
| Hosting | Netlify (frontend), Render (API), TiDB Cloud (MySQL-compatible database) |

## Architecture

```mermaid
flowchart LR
  B["Browser<br/>React + Vite SPA"] -- "JSON over HTTPS + JWT" --> A["Express API<br/>auth, roles, validation"]
  A -- "parameterised SQL" --> D[("MySQL")]
```

```
lesstab-emr/
├── frontend/                React single-page app
│   ├── src/
│   │   ├── App.jsx          routes, login state, error boundary
│   │   ├── api.js           Axios instance (adds the JWT, handles expired sessions)
│   │   ├── hooks.js         data-loading hooks (appointments, doctors, invoices, users)
│   │   ├── nav.js           menu + which role sees which page
│   │   ├── components/      Sidebar, forms, calendar, slot grid, toasts...
│   │   └── pages/           Home, Login, dashboards, Scheduler, Patients, Billing, Checkout...
│   └── tests/e2e.test.jsx   end-to-end tests
└── backend/
    ├── server.js            app setup: security, CORS, rate limits, routes
    ├── db.js, config.js     MySQL pool, transactions
    ├── middleware/auth.js   JWT check + role guard
    ├── routes/              auth, doctors, appointments, invoices, users, demoRequests
    ├── sql/schema.sql       database tables
    └── scripts/             db:init and db:seed (also used by AUTO_INIT_DB)
```

### Database

`doctors` · `users` (role + optional link to a doctor) · `appointments` · `invoices` · `payments` · `demo_requests`

The unique rule that prevents double-booking is a generated column (`slot_key`) that is `NULL` for cancelled appointments, so a cancelled slot can be booked again.

---

## Run it locally

**Requirements:** Node.js 20.19+ (or 22.12+) and MySQL (XAMPP works on Windows; start MySQL in its control panel).

```bash
git clone https://https://github.com/kiranvmohan/less_tab.git
cd less_tab
```

**1. Backend**

```bash
cd backend
npm install
cp .env.example .env        # Windows: copy .env.example .env
```

Edit `.env`: set `DB_PASSWORD` if your MySQL has one, and set `JWT_SECRET` to a long random string:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

```bash
npm run db:init             # creates the database and tables
npm run db:seed             # adds 4 doctors and the 3 demo accounts
npm run dev                 # http://localhost:5000  (check /api/health)
```

**2. Frontend** (new terminal)

```bash
cd frontend
npm install
cp .env.example .env
npm run dev                 # http://localhost:5173
```

**3. Tests** (backend running against a fresh database)

```bash
cd frontend
npm test
```

The tests drive the real screens: wrong password, booking, double-booking rejection, check-in, payment with a wrong then correct OTP, the doctor flow, admin pages, creating a second doctor's login and the mobile menu.

---

## Environment variables

**Backend (`backend/.env`)**

| Variable | Purpose |
|---|---|
| `PORT` | API port (default 5000; hosts set it automatically) |
| `NODE_ENV` | `production` enables proxy trust and strict CORS |
| `DB_HOST` `DB_PORT` `DB_USER` `DB_PASSWORD` `DB_NAME` | MySQL connection (on Railway the `MYSQL*` variables are used automatically) |
| `DB_SSL` | `true` for an encrypted connection (needed by hosted databases such as TiDB Cloud) |
| `JWT_SECRET` | Signs login tokens. **Required**, the server refuses to start with the default |
| `CLIENT_URL` | Allowed frontend origin(s), comma separated, no trailing slash |
| `PAYMENT_MODE` | `demo` records payments without a gateway |
| `SEED_PASSWORD` | Password for the seeded demo accounts |
| `AUTO_INIT_DB` | `true` creates tables and demo accounts on startup (useful for the first deploy) |

**Frontend (`frontend/.env`)**

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | API address, must end with `/api` |
| `VITE_DEMO` | `true` shows the demo-account hint on the login page |

---

## API reference

All routes are under `/api`. Protected routes need `Authorization: Bearer <token>`.

| Method | Route | Access | Description |
|---|---|---|---|
| GET | `/health` | public | Health check |
| POST | `/auth/login` | public | Email + password (+ optional role) → token |
| GET | `/auth/me` | any user | Current user |
| POST | `/auth/change-password` | any user | Change own password |
| GET | `/doctors` | any user | List doctors |
| POST | `/doctors` | Admin | Add a doctor |
| PATCH | `/doctors/:id/availability` | Admin | Mark available / away |
| GET | `/appointments?date=YYYY-MM-DD` | any user | List (doctors see only their own) |
| POST | `/appointments` | Admin, Receptionist | Book (also creates the invoice) |
| PATCH | `/appointments/:id/status` | Admin, Receptionist, Doctor (own) | Update status; cancelling cancels the unpaid invoice |
| GET | `/invoices`, `/invoices/:number` | Admin, Receptionist | List / one invoice |
| POST | `/invoices/:number/pay` | Admin, Receptionist | Record a payment (demo mode) |
| GET, POST | `/users` | Admin | List users / create a Doctor or Receptionist login |
| POST | `/demo-requests` | public | Home-page demo request form |
| GET | `/demo-requests` | Admin | View demo requests |

---

## Security

- Passwords hashed with **bcrypt**; the login error never reveals whether an email exists.
- **JWT** tokens expire after 8 hours; an expired token sends the user back to the login page.
- Every database query is **parameterised** (protection against SQL injection).
- **Role checks on the server** for every route; doctors can only read or change their own appointments.
- **Helmet** security headers, a **CORS allow-list**, request body size limit, and **rate limiting** (stricter on failed logins and on the public demo form).
- Input validation on the server (phone number, age, dates, password strength).
- The server refuses to start without a real `JWT_SECRET`; `.env` files are git-ignored.

## Payments

The checkout is a **simulation** (`POST /invoices/:number/pay` only works when `PAYMENT_MODE=demo`). Real internet banking and OTP verification are performed by a payment gateway on its own secure page, never in the application itself. The production flow would be:

1. The backend creates an order with the gateway (Razorpay, Cashfree...) for the invoice amount.
2. The frontend opens the gateway's hosted checkout (UPI, net banking, cards, bank OTP).
3. The gateway calls the backend (webhook) and/or the frontend returns a signature; the **backend verifies the signature** with its secret key.
4. Only after verification is the invoice marked paid and a payment row stored.

The card details never touch this application, which keeps it outside PCI-DSS scope.

---

## Deployment

Recommended free setup: **Netlify** (frontend) + **Render** (API) + **TiDB Cloud** (MySQL-compatible database). Render has no MySQL, so the database lives at TiDB Cloud.

**1. Database → TiDB Cloud Starter (free)**

1. Sign up at tidbcloud.com and create a **Starter** instance with **MySQL-compatible** selected (free quota, no credit card for your first five instances).
2. Open the instance's **Connect** dialog, create a password and note the **host**, **port** (4000), **user** (it looks like `abc123.root`), **password** and database name (`test`).

**2. API → Render (free web service)**

1. New → **Blueprint**, select this repository (it reads `render.yaml`), or create a **Web Service** by hand with build command `cd backend && npm ci` and start command `cd backend && npm start`.
2. Set the variables (the Blueprint creates `JWT_SECRET` for you):

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `JWT_SECRET` | long random string (auto-generated by the Blueprint) |
| `CLIENT_URL` | your Netlify address, no trailing slash |
| `PAYMENT_MODE` | `demo` |
| `AUTO_INIT_DB` | `true` (creates tables and demo accounts on first start) |
| `DB_SSL` | `true` |
| `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `DB_NAME` | from TiDB Cloud (port `4000`, name `test`) |

3. When the deploy finishes, open `https://less-tab.onrender.com/api/health`; it should show `{"ok":true}`. Then set `AUTO_INIT_DB` back to `false`.

**3. Frontend → Netlify**

1. New site → import the GitHub repository. Base directory `frontend`, build command `npm run build`, publish directory `dist` (already in `frontend/netlify.toml`).
2. Environment variables: `VITE_API_URL=https://<your-service>.onrender.com/api` and `VITE_DEMO=true`, then **trigger a new deploy** (these values are baked in at build time).
3. `public/_redirects` makes refreshes on routes like `/app/billing` work.

> **Free-tier behaviour:** Render's free web service sleeps after 15 minutes without traffic and takes up to a minute to wake, so open the site shortly before showing it. With TiDB, invoice numbers may jump (e.g. `INV-30001`) because it allocates IDs in batches.

**Alternatives**

- *Frontend on Render:* uncomment the static-site block in `render.yaml` (build `cd frontend && npm ci && npm run build`, publish `frontend/dist`, rewrite `/*` to `/index.html`).
- *API + MySQL on Railway:* deploy `backend` and add a MySQL database in one project; the `MYSQL*` variables are picked up automatically. Railway's free plan may require GitHub verification or a card for new accounts.

---

## Known limitations and roadmap

This is a demo, so these are deliberate gaps:

- [ ] Real payment gateway integration (Razorpay) with webhook verification
- [ ] Patient-facing portal (self-booking, own bills)
- [ ] "Forgot password" and admin password reset; email / SMS appointment reminders
- [ ] Clinical notes, prescriptions and lab reports (records currently show visit history)
- [ ] Store the token in an `httpOnly` cookie instead of `sessionStorage`
- [ ] Pagination, audit log, database migrations tool, unit tests, CI pipeline
- [ ] Multi-clinic support and a compliance review (no compliance with health-data regulations is claimed)
- [ ] Replace the placeholder contact details and sample pricing on the home page before real use

## Built with AI assistance

The application was designed and generated through an iterative conversation with Claude (Anthropic): requirements and design decisions came from me, the code was generated and revised with AI, and I ran, tested, debugged and deployed it. The automated test suite and the security measures above were part of that process.
