# Civic Tracker India

A mobile-first hyperlocal civic and commute issue tracker for citizens across India (demo city: **Bengaluru**). Residents can pin potholes, broken streetlights, waterlogging, and traffic bottlenecks anywhere in India on an interactive OpenStreetMap, upload compressed camera photos, upvote high-impact problems, and track repair progress from **Reported -> In Progress -> Resolved**.

---

## Step 0: Account Setup (Supabase, GitHub, Vercel)

1. **Create a Supabase project (free):**
   - Sign up at [supabase.com](https://supabase.com) and click **New Project**.
   - Choose a region close to India (**Mumbai `ap-south-1`** or **Singapore `ap-southeast-1`**).
   - Save your database password somewhere private (never share it in chat or commit it to Git).
2. **Run the database schema:**
   - In Supabase, open **SQL Editor** -> **New query**.
   - Paste the entire `supabase/schema.sql` file and click **Run**.
   - This script is idempotent (safe to run more than once) and creates all tables (`cities`, `departments`, `category_routing`, `default_routing`, `profiles`, `issues`, `votes`, `status_history`, `notifications`, `abuse_reports`), triggers, Row Level Security (RLS), the `issue-photos` Storage bucket, Realtime, 7 starter cities, and 10 Bengaluru seed issues.
3. **Copy your public API keys into `.env`:**
   - Open **Project Settings** (gear icon) -> **API**.
   - Copy **Project URL** and **anon public** key (NEVER use `service_role` in the frontend!).
   - Create `.env` locally from `.env.example`:
     ```bash
     cp .env.example .env
     ```
   - Paste your `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` into `.env`.
4. **Email confirmation setting:**
   - Open **Authentication -> Providers -> Email**.
   - For local testing only, you may turn **Confirm email** OFF.
   - **Important:** Turn **Confirm email** back **ON** before publishing for real citizens.
5. **Create GitHub and Vercel accounts (free):**
   - Sign up at [github.com](https://github.com) and [vercel.com](https://vercel.com) so you can publish your site live.

---

## Running Locally

```bash
npm install
npm run dev
```

Open the URL printed in your terminal (for example `http://localhost:3000`).

*(If `.env` is not configured yet, the app automatically runs in **Local Preview Mode** using browser `localStorage` so you can explore the map, reporting flow, upvotes, and `/admin` right away.)*

---

## Loading Every City, Town, and Village in India (GeoNames)

The database starts with 7 major cities so you can test immediately. To enable search and auto-routing for **all ~50,000+ cities, towns, and villages in India** using free GeoNames data (CC BY 4.0):

1. Download and unzip both files from [download.geonames.org/export/dump/](https://download.geonames.org/export/dump/):
   - `IN.zip` (unzip to get `IN.txt`)
   - `admin1CodesASCII.txt`
2. Put both files in the same folder as `scripts/prepare_places.py` (or run from that folder):
   ```bash
   python scripts/prepare_places.py
   ```
   This creates `places.csv` with columns `name, state, latitude, longitude, population`.
3. In your **Supabase Dashboard**:
   - Go to **Table Editor** -> **`cities`**.
   - Click **Insert** -> **Import data from CSV** and upload `places.csv`.
   - Map the columns (`name`, `state`, `latitude`, `longitude`, `population`) and import.
4. Once imported:
   - The **State** dropdown and **search-as-you-type** place box query Supabase dynamically (never downloading all rows to the browser).
   - New issues anywhere in India automatically match the nearest place and route to its local or default department.

---

## Adding a New City (One SQL Command)

To add a city manually and automatically create its 4 dedicated departments (`Roads`, `Streetlights`, `Storm Water and Drains`, `Traffic Police`), run one line in Supabase **SQL Editor**:

```sql
select public.add_city('Jaipur', 'Rajasthan', 26.9124, 75.7873);
```

You can also pass a 5th optional parameter for a department contact email:

```sql
select public.add_city('Jaipur', 'Rajasthan', 26.9124, 75.7873, 'jaipur-roads@example.com');
```

---

## Make Yourself an Admin & Assign Your Department

1. Sign up in the app using your email and password.
2. In Supabase **SQL Editor**, run:
   ```sql
   update public.profiles
   set
     role = 'admin',
     department_id = (select id from public.departments where name = 'Bengaluru - Roads')
   where email = 'your@email.com';
   ```
   *(Replace `'Bengaluru - Roads'` with `'Bengaluru - Streetlights'`, `'Bengaluru - Storm Water and Drains'`, `'Bengaluru - Traffic Police'`, `'Local Body - Roads'`, or omit `department_id` to moderate all issues across India.)*

---

## Step 9: Publish Checklist

- [ ] `.env` is listed in `.gitignore` and is **not** pushed to GitHub
- [ ] Push code to GitHub, then import the repository in **Vercel**
- [ ] Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in **Vercel -> Project Settings -> Environment Variables**
- [ ] Confirm `vercel.json` contains `{ "rewrites": [{ "source": "/(.*)", "destination": "/" }] }` so refreshing `/issues/:id` or `/admin` does not 404
- [ ] In Supabase **Authentication -> URL Configuration**, set **Site URL** to your Vercel link and add your Vercel link to **Redirect URLs**
- [ ] Turn **Confirm email** **ON** in Supabase **Authentication -> Providers -> Email**
- [ ] Verify Row Level Security (RLS) is enabled on every table by running this query in Supabase **SQL Editor** (every table should show `rowsecurity = true`):
  ```sql
  select tablename, rowsecurity
  from pg_tables
  where schemaname = 'public'
  order by tablename;
  ```
- [ ] Test on the **live Vercel link on a phone**: sign up, report an issue with a camera photo, upvote, verify real-time notification bell, and update status in `/admin`
- [ ] Test with a normal user account that they **cannot** update issue status or change their own role
- [ ] Make yourself an admin with SQL and assign your department (see above)
- [ ] **Reminder:** Free Supabase projects pause after about 7 days of inactivity—open your Supabase dashboard before any live demo!

---

## Known Limits and Future Work

- **Official department integration:** Currently routes issues to local/default department rows in Supabase; integrating directly with municipal ticketing systems (BBMP, BMC, MCD, etc.) requires official APIs or webhooks.
- **Email alerts with a verified domain:** In-app notifications work in real time via Supabase Realtime; sending outbound emails to officers requires a Supabase Edge Function paired with a verified email domain (e.g., Resend or Postmark).
- **Image moderation:** Currently relies on privacy notices ("do not photograph faces or vehicle number plates") and citizen abuse reporting; automated blur/NSFW checks can be added via a Storage trigger or Edge Function.
- **Rate limiting:** High-traffic deployments should add Cloudflare or Edge Function rate limits on issue creation, uploads, and abuse reports.
- **Marker clustering at national scale:** Client-side clustering via `react-leaflet-cluster` combined with bounding-box queries handles thousands of pins smoothly; millions of national pins would benefit from server-side spatial clustering or PostGIS.
- **PostGIS upgrade:** Nearest-place lookup currently uses a bounding-box index (`0.3` / `1.0` / `3.0` degrees) with cosine-weighted distance in plain SQL so zero extra extensions are required; enabling PostGIS (`earthdistance` / `geography` indexes) is a clean future upgrade.
- **Paid map tile provider for heavy traffic:** Public OpenStreetMap tiles work well for low-to-medium traffic, while heavy production traffic should move to a commercial OSM tile provider (e.g., MapTiler or Stadia Maps) per OSM tile policy.
- **More Indian languages:** Built with a clean translation dictionary (`src/lib/translations.js`) supporting English and Kannada (`en` / `kn`), ready for Hindi, Tamil, Telugu, Marathi, Bengali, and more.
- **Backups on a paid plan:** Free Supabase projects do not include automated daily point-in-time backups; upgrade before storing critical civic records.
- **Attribution:** Place data by GeoNames ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)). Map tiles &copy; OpenStreetMap contributors.
