# Ledger — personal life console

A private web app for tracking habits, daily activities, expenses, professional work, and personal goals — with secure login, an admin role that can assign tasks across users, CSV/Excel export, and email reports.

## What's already done for you

- Full Next.js project, wired to your real Supabase project (URL + public key already filled in `.env.local.example`)
- Database schema with row-level security (`supabase/schema.sql`) — each user only sees their own data; the admin role can see and assign tasks to everyone
- All 5 modules (Habits, Daily activities, Expenses, Professional work, Personal goals), each with add / track / contextual suggestions / CSV export
- Admin panel: view every local user, see their open tasks and tracked spend, assign them a task with a deadline, export one combined report
- Email report API route ready to connect to Resend

## One-time setup (do this before deploying)

### 1. Run the database schema
In your Supabase project: **SQL Editor → New query** → paste the entire contents of `supabase/schema.sql` → **Run**.

### 2. Create your two accounts
Go to **Authentication → Users → Add user → Create new user** in Supabase, and create:
- An account for yourself (Tarun) — pick any email you can access, set your own password, tick **Auto Confirm User**
- An account for Sarbani — same process, her own email and password

Then copy each user's UUID (click their row to see it) and run the matching `insert into profiles ...` query from `supabase/seed.sql`, filling in the real UUIDs. This marks your account as `admin` and Sarbani's as `member`.

From then on, you both log in at `/login` using the **email and password** you set here (not "Tarun"/"Sarbani" directly — those become your display names inside the app).

### 3. Get your remaining secret keys
- In Supabase: **Project Settings → API → service_role key** (a second, more powerful key) — paste it into `.env.local` as `SUPABASE_SERVICE_ROLE_KEY`. Keep this one truly secret — never put it in code that reaches the browser.
- In Resend: **API Keys → Create API Key** — paste it into `.env.local` as `RESEND_API_KEY`.

## Local setup

```bash
npm install
cp .env.local.example .env.local
# edit .env.local and fill in the two secret keys from step 3 above
npm run dev
```
Visit `http://localhost:3000` to test it on your own machine first.

## Pushing to GitHub

```bash
git add .
git commit -m "Initial commit: Ledger app"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/ledger-os.git
git push -u origin main
```
(Replace `YOUR_USERNAME` with your actual GitHub username — find the exact URL on your repo's GitHub page under the green "Code" button.)

## Deploying to Vercel (this gives you the live link)

1. Go to **vercel.com** → **Add New → Project** → select your `ledger-os` GitHub repo → **Import**
2. Before clicking Deploy, open **Environment Variables** and add all five values from your `.env.local` file (the two public ones plus the three secret ones)
3. Click **Deploy**

After a minute or two, Vercel gives you a live link like `https://ledger-os.vercel.app` — this works identically on your phone, laptop, and any PC.

## Updating the site later

Any time you want to change something:
```bash
git add .
git commit -m "describe what changed"
git push
```
Vercel automatically redeploys within a minute of every push — no extra steps needed.

## Notes on what's intentionally not automated yet

- Email reports send when the `/api/reports/send` route is called with a user ID and period — wiring this to an actual daily/weekly/monthly schedule needs a Vercel Cron job (Vercel Project → Settings → Cron Jobs), which is a small additional step once the rest is live and tested.
- New signups via `/signup` always join as `member` — only you can promote someone to `admin`, by updating their `role` directly in the Supabase `profiles` table.
