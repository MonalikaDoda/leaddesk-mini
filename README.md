# LeadDesk Mini

A small lead-capture tool: a public form that writes to a database, and an
admin dashboard to search leads and move them through New → Contacted → Closed.

Built for the Digital Heroes Full Stack Development training task (Task A + Task B).

- **Live landing page:** `<ADD DEPLOYED URL>`
- **Admin URL:** `<ADD DEPLOYED URL>/admin` (login at `/admin/login`)
- **Test credentials:** `<ADD EMAIL>` / `<ADD PASSWORD>` (a throwaway account made for review, not a real one)
- **Loom walkthrough:** `<ADD LOOM LINK>`

---

## Stack and why

- **Frontend:** React + Vite, plain CSS (no component library — the surface
  area here is one form and one table, a library would be overhead)
- **Backend:** Node + Express
- **Database:** MongoDB (Atlas free tier) via Mongoose
- **Auth:** bcrypt-hashed password stored in the database + JWT in an
  httpOnly cookie

I picked Mongo over a relational DB mainly because the schema is small and
flat with no joins — a document per lead is a natural fit, and Atlas's free
tier makes Task B's deploy step painless. The tradeoff: no foreign-key
constraints and no built-in migrations, which is fine at this scale but is
the first thing I'd revisit if this needed multiple related collections.

## Data model

**Lead**

| field       | type                              | notes                              |
|-------------|-----------------------------------|-------------------------------------|
| name        | string, 2–100 chars                | required                            |
| email       | string, regex-validated            | required, lowercased on save        |
| budgetRange | enum: `<1k`, `1k-5k`, `5k-20k`, `20k+` | required                       |
| message     | string, 10–2000 chars              | required                            |
| status      | enum: `New`, `Contacted`, `Closed` | defaults to `New`                   |
| createdAt / updatedAt | timestamps                | auto-managed by Mongoose            |

Indexes: a text index on `name`/`email` backs the admin search box, and a
`createdAt` index keeps the default newest-first sort fast as the table grows.

**Admin**

| field        | type   | notes                                  |
|--------------|--------|------------------------------------------|
| email        | string | unique, lowercased                        |
| passwordHash | string | bcrypt hash — the plaintext is never stored or logged |

There's deliberately no `role` or `permissions` field yet — there's exactly
one admin type in this brief, so I didn't build for a distinction that
doesn't exist. If a second admin tier showed up, that's a one-field addition
plus a check in `requireAuth`, not a rearchitecture.

## Auth approach (Task B)

The admin account is a real database record, not a string in the code:

1. `npm run seed:admin` (in `/server`) reads `SEED_ADMIN_EMAIL` /
   `SEED_ADMIN_PASSWORD` from `.env`, hashes the password with bcrypt, and
   upserts the `Admin` document. This is the only place the plaintext
   password ever exists, and it's not committed anywhere.
2. `POST /api/auth/login` looks up the admin by email, compares the
   submitted password against the stored hash with `bcrypt.compare`, and — if
   it matches — signs a JWT (8-hour expiry) and sets it as an **httpOnly,
   sameSite cookie**. Not localStorage: httpOnly means client-side JS
   (including any injected via XSS) can't read the token.
3. `requireAuth` middleware verifies that cookie on every `/api/leads` GET
   and every status PATCH. No cookie or a bad signature → `401`, and the
   frontend redirects to `/admin/login`.
4. `POST /api/auth/logout` clears the cookie server-side.
5. Login failure responses don't reveal whether the email or the password
   was wrong — same generic "Invalid credentials" either way, so the
   endpoint can't be used to enumerate admin emails.

What I'd add before letting a real client rely on this: rate-limiting on
`/api/auth/login` (currently unlimited attempts), password reset flow, and
refresh tokens instead of a flat 8-hour expiry.

## Validation (Task A)

Every field is validated twice, on purpose:

- **Client-side** (`Landing.jsx`): inline errors on blur, so people find out
  about a typo before they hit submit — this is UX, not a security boundary.
- **Server-side** (`routes/leads.js` + the Mongoose schema): the real gate.
  A request that skips the browser entirely (curl, Postman, a bot) hits the
  same checks and gets a `400` with field-level errors back.

## Running locally

```bash
# 1. Backend
cd server
cp .env.example .env         # fill in MONGO_URI and JWT_SECRET
npm install
npm run seed:admin           # creates the admin account from .env
npm run dev                  # http://localhost:5000

# 2. Frontend (separate terminal)
cd client
cp .env.example .env         # VITE_API_URL=http://localhost:5000
npm install
npm run dev                  # http://localhost:5173
```

## Deploying (what I actually did)

Frontend and backend are deployed as **one Render web service** — Express
serves the built React app directly (see the static-file block at the
bottom of `server/index.js`), so both live on the same origin. That avoids
cross-site cookie issues entirely (no `SameSite=None` needed, no risk of a
browser blocking the auth cookie as third-party) and means one dashboard
and one set of environment variables instead of two.

1. **Database:** created a free MongoDB Atlas cluster, added a database
   user, allowed access from anywhere (`0.0.0.0/0` — fine for a training
   task, would restrict this for anything real), copied the connection
   string into `MONGO_URI`.
2. **App:** pushed this repo to GitHub, created a Render **Web Service**
   pointed at it, with:
   - Build command: `npm run build` (root `package.json` — builds the
     client, then installs server deps)
   - Start command: `npm start` (root `package.json` — runs `server/index.js`)
   - Env vars: `MONGO_URI`, `JWT_SECRET` (long random string),
     `COOKIE_SECURE=true`, `SEED_ADMIN_EMAIL`, `SEED_ADMIN_PASSWORD`
   - `CLIENT_ORIGIN` isn't needed in production since frontend and API
     share an origin — it's only used as a local-dev fallback.
3. Ran `npm run seed:admin` locally, pointed at the same Atlas connection
   string Render uses, to create the real admin account (Render's free tier
   doesn't offer shell access, so this can't be run from Render itself).
4. Confirmed the whole flow in a fresh incognito window: submit a lead on
   the live landing page → log into `/admin` with the seeded credentials →
   see the lead → toggle its status → refresh → status persisted.

## Note on Task A vs Task B

The brief presents these as two scorecards, but Task B explicitly builds on
Task A's product ("take LeadDesk Mini from Task A..."), and only Task A
lists a repo deliverable — so I treated this as **one product, one repo,
one deployment**, submitted once, rather than two separate builds. Auth was
built in from the start rather than added as a separate pass.

## Assumptions made

- "Budget range" is a fixed set of four bands rather than free text — easier
  to filter/report on later, and it's what most lead-capture forms actually do.
- One admin account is enough for this scope; multi-admin support isn't built.
- "Search" means name-or-email substring match, not full-text across the
  message body — that's what an admin triaging leads is most likely to
  search by.
- Status changes are a single click that cycles New → Contacted → Closed →
  New, rather than a dropdown — faster for the common case of moving one
  lead forward, though it means you can't jump straight from New to Closed
  in one click (two clicks instead).

## Where I used AI, and what I changed

I used Claude (Anthropic) to scaffold the initial build — the Express routes,
Mongoose schemas, the bcrypt/JWT auth flow, and the React pages — from a
description of what Task A and Task B needed, and used GitHub Copilot for
inline fixes while editing locally. From there I went through it and made it
mine: reviewed the validation rules and data model against what the brief
actually asked for, chose the single-click status-cycle interaction over a
dropdown, wrote the landing page copy myself, and made the call to deploy
frontend and backend as one Render service instead of splitting them across
two platforms, once I understood the cross-site cookie risk that split
deployment would have introduced.

The debugging after that was real, hands-on troubleshooting, not
one-shot generation: fixing an unwhitelisted IP on Atlas, switching to a
non-SRV MongoDB connection string after a local DNS issue kept blocking
`mongodb+srv://` lookups, catching that `.env` needed to live in `/server`
specifically (not the repo root) for the seed script to find it, and finding
and fixing a real bug — the production build was silently pointing at
`localhost:5000` because `VITE_API_URL` had no safe default, which meant the
live admin login was failing with `ERR_CONNECTION_REFUSED` until I traced it
through the browser console and corrected the fallback to a relative path.

What I'd push back on if I did this again: I'd want to sanity-check the
"single admin, no roles" assumption and the exact wording of "budget range"
against a real client conversation rather than assuming — those were my
calls, not something I verified against a stakeholder.