# বিশ্বাস এগ্রো — Biswas Agro Management

High-quality professional **3D agro management + investor webapp**. Bangla + English,
admin & investor panels, full farm accounting. Vite + React + TypeScript + Tailwind CSS v4
+ Three.js + Supabase.

**Live:** https://dropmagnetx420.github.io/Agro-management-/

## Features (A–Z)

- **Public home** — animated 3D farm (barn with farm name, silo, pond, cows, chickens,
  goats, trees, fixed signboard), live farm stats, 6 quick cards
  (আয় / ব্যয় / বেচা / কেনা / উৎপাদন / রিপোর্ট) under the 3D card, compact professional footer.
- **20 modules, all CRUD** — গরু, মুরগি, ছাগল, হাঁস ও অন্যান্য, উৎপাদন (দুধ/ডিম),
  খাবার মজুদ ও খরচ, কেনা, বেচা, আয়, ব্যয়, বিনিয়োগকারী, বিনিয়োগ, লভ্যাংশ বণ্টন,
  কর্মী ও বেতন, কাজের তালিকা, টিকা ও চিকিৎসা, প্রজনন ও গর্ভধারণ, মৃত্যু রেকর্ড,
  সম্পদ, ঋণ ও বাকি. Search / filter / sort / bulk delete / CSV export / mobile card lists.
- **Admin panel** — dashboard with today/week/month/year filters, KPI count-ups,
  income-vs-expense charts, expense breakdown donut, alerts (low feed, vaccine due,
  loan due, overdue task), activity timeline, reports with print/PDF + CSV,
  JSON backup/restore, settings (farm profile, profit-share %).
- **Investor panel** — portfolio, total investment, payout history, ROI,
  distributable profit, per-investor share. Investors see everything;
  only the admin/owner can add, edit or delete (enforced in UI **and** store logic,
  and by Supabase RLS).
- **Auth** — Google + email + phone OTP via Supabase Auth; admin entry only via
  `#/fijir` (no admin link anywhere in the UI); local PIN fallback (PBKDF2 + lockout)
  until Supabase is connected; profile page with changeable photo.
- **Bangla + English** — full i18n, ৳ formatting, Bangla numerals in BN mode.
- **Production mode** — no demo/seed data; clean start with first-run setup checklist.
  Works offline on-device (localStorage) until Supabase env vars are set.
- **Fast & mobile-first** — Preact compat (~37 kB gzip initial JS+CSS), route code-splitting, idle-deferred Three.js (tap-to-load on slow networks), async fonts, versioned service-worker cache (network-first pages, never stale), skeleton loading, bottom nav,
  command-palette search (⌘K / search icon), accessible labels/focus/contrast.

## Run locally

```bash
bun install
bun run dev        # development
bun run build      # production build (typecheck + vite)
bun run preview    # preview the build
```

## Supabase setup (live database)

1. Create a project at https://supabase.com → **SQL Editor**.
2. Run the files in `supabase/` **in order**: `01_schema.sql` → `02_rls.sql` →
   `03_public_stats.sql` → `04_avatar.sql`.
   In `01_schema.sql`, first replace `owner@gmail.com` with the real admin Gmail.
3. **Direct Google login (one tap)** — the app already has the official
   "Google দিয়ে লগইন করুন / Continue with Google" button (login page top,
   admin `#/fijir` page, and home hero). To switch it on live:
   - **Google Cloud Console** → APIs & Services → Credentials → Create
     **OAuth client ID** (Web application). Authorized redirect URI:
     `https://YOUR-PROJECT-REF.supabase.co/auth/v1/callback`
     Copy the **Client ID** and **Client secret**.
   - **Supabase Dashboard → Authentication → Providers → Google**: enable it
     and paste that Client ID + secret.
   - **Supabase → Authentication → URL Configuration**:
     - Site URL: `https://dropmagnetx420.github.io/Agro-management-/`
     - Redirect URLs (add all):
       - `https://dropmagnetx420.github.io/Agro-management-/`
       - `https://YOUR-VERCEL-APP.vercel.app/` (after Vercel deploy)
       - `http://localhost:5173/` (local dev)
   - Set the env vars in step 4 and redeploy. After Google sign-in the app
     lands the admin Gmail (in `VITE_ADMIN_EMAILS`) on the dashboard and
     everyone else on the investor panel (approved-investor gate still applies).
   - Also enable Email, and Phone if you want OTP (SMS provider needed).
4. Copy `.env.example` to `.env` (local) and set the same variables in Vercel:
   - `VITE_SUPABASE_URL` — Project Settings → API → Project URL
   - `VITE_SUPABASE_ANON_KEY` — anon public key (never the service-role key)
   - `VITE_ADMIN_EMAILS` — admin Gmail(s), comma separated
5. **Approve investors:** a new Google/email signup cannot read farm data until you add
   their email: `insert into public.approved_investors (email, name) values ('x@gmail.com','Name');`
   Only emails in `app_admins` can write. This is enforced by RLS (`02_rls.sql`).

Until these are set, the app runs in on-device mode: admin via `#/fijir` PIN,
data saved in the browser. The header badge shows which mode is active.

## Deploy

### Vercel
Import this GitHub repo in Vercel (framework: Vite, build `bun run build`, output `dist` —
already in `vercel.json`), add the three env vars above, deploy. Every push to `main`
then auto-deploys.

### GitHub Pages (current live)
GitHub Pages serves the `gh-pages` branch (production `dist/` build, relative base so the
same build works on Pages subpath and Vercel). `.github/workflows/pages.yml` is included
for automatic Actions deploys once workflow permission is granted to the GitHub App. Optional repo variables `VITE_SUPABASE_URL`,
`VITE_SUPABASE_ANON_KEY`, `VITE_ADMIN_EMAILS` enable the live database there too.

### Netlify
`netlify.toml` is included; import the repo and set the same env vars.

## Security notes

- RLS approved-investor gate: random signups cannot read financial records.
- Local PIN: PBKDF2 (120k iterations) + 5-try lockout. CSV export is formula-injection safe.
- JSON import is validated/sanitised; backup/restore/reset are admin-only.
- CSP + referrer meta in `index.html`. No secrets in the repo — only the anon key is used client-side.

## বাংলা সংক্ষেপ

বিশ্বাস এগ্রোর সম্পূর্ণ খামার ব্যবস্থাপনা অ্যাপ — 3D খামার, আয়-ব্যয়, গরু-মুরগি-ছাগল
কেনা-বেচা, খাবার খরচ, বিনিয়োগকারী প্যানেল, লভ্যাংশ হিসাব — সব এক জায়গায়,
বাংলা ও ইংরেজিতে। অ্যাডমিন ঢুকবেন `#/fijir` দিয়ে। Supabase চালু করতে উপরের
ধাপগুলো অনুসরণ করুন: SQL ফাইল 01→04 চালান, env var বসান, বিনিয়োগকারীর ইমেইল
`approved_investors`-এ যোগ করে অনুমোদন দিন।
