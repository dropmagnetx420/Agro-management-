# বিশ্বাস এগ্রো — খামার ব্যবস্থাপনা ও বিনিয়োগকারী প্ল্যাটফর্ম

**Biswas Agro — Farm Management & Investor Platform**

পাবলিক হোম পেজে খামারের লাইভ তথ্য (কয়টা গরু, মুরগি, ছাগল, হাঁস), গরু-মুরগি-ছাগল, কেনাবেচা, আয়-ব্যয়, খাবারের মজুদ, কর্মী, টিকা, সম্পদ, ঋণ আর বিনিয়োগকারীর লাভ বণ্টন — পুরো খামারের হিসাব এক জায়গায়। বাংলা + English, ৩ডি খামার ভিউসহ।

Everything a mixed cattle + poultry farm needs in one place: livestock, trading, income and expenses, feed stock, staff, vaccination, assets, loans, and automatic investor profit sharing. Bangla + English UI with a live 3D farm scene.

---

## ফিচার / Features

- **৩ডি খামার ড্যাশবোর্ড** — Three.js দিয়ে তৈরি লো-পলি খামার (শেড, সাইলো, পুকুর, গরু, মুরগি), মাউস ঘোরালে প্যারালাক্স
- **পাবলিক হোম পেজ (`#/`)** — লগইন ছাড়াই সবাই খামারের লাইভ তথ্য দেখতে পান: গরু, মুরগি, ছাগল, হাঁস, মোট পশুপাখি, আজকের দুধ/ডিম, বিনিয়োগকারী সংখ্যা, খাত পরিচিতি, যোগাযোগ। আর্থিক হিসাব পাবলিক নয়
- **অ্যাডমিন প্যানেল (`#/fijir`)** — শুধু মালিকের প্রবেশপথ, পাবলিক UI-তে কোথাও লিংক নেই; `#/admin` বা ভুল রুট হোমে ফেরত পাঠায়। ১৭টি মডিউল, প্রতিটিতে যোগ/সম্পাদনা/মুছুন, খোঁজা, ফিল্টার, CSV ডাউনলোড, প্রিন্ট
  - গরু · মুরগি · ছাগল · উৎপাদন (দুধ/ডিম) · খাবার ও মজুদ
  - কেনা · বেচা · আয় · ব্যয় (বিকাশ/নগদ/রকেট/ব্যাংকসহ)
  - বিনিয়োগকারী · বিনিয়োগ · লাভ বণ্টন (অংশ অনুযায়ী অটো হিসাব)
  - কর্মী · কাজ · চিকিৎসা ও টিকা · সম্পদ · ঋণ ও বাকি
- **লগইন (`#/login`)** — Google, Gmail/ইমেইল+পাসওয়ার্ড (ম্যাজিক লিংকসহ) ও মোবাইল OTP; অ্যাডমিন Gmail deploy-এর সময় `VITE_ADMIN_EMAILS`-এ সেট হয়
- **হেডার প্রোফাইল** — ডানদিকে প্রোফাইল অপশন; সবাই খামারের প্রোফাইল দেখতে পারেন, পরিবর্তন শুধু অ্যাডমিন
- **বিনিয়োগকারী প্যানেল** — নিজের বিনিয়োগ, অংশ %, অর্জিত/পরিশোধিত/বাকি লাভ, ROI, মাসিক লাভের চার্ট, পেআউট ইতিহাস
- **অনুমতি (Permission)** — বিনিয়োগকারীরা ড্যাশবোর্ড, সব ১৭ মডিউল, রিপোর্ট ও সেটিংসসহ **সবকিছু দেখতে** পারেন (CSV/প্রিন্টসহ), কিন্তু যোগ/সম্পাদনা/মুছে ফেলা শুধু **মালিক/অ্যাডমিন** করতে পারেন (নিচের টেবিল দেখুন)
- **ডিজাইন** — [bishwasagro.com](https://bishwasagro.com)-এর ব্র্যান্ড কালার: বার্ন্ট অরেঞ্জ `#C2410C` + ওয়ার্ম ক্রিম `#FAF7F2` + স্টোন ইনক `#1C1917` + অ্যাম্বার অ্যাকসেন্ট; দ্রুত লোডিংয়ের জন্য পেজ-ভিত্তিক কোড স্প্লিটিং ও অলস (lazy) ৩ডি সিন
- **রিপোর্ট** — মাসিক লাভ-ক্ষতি, খাত অনুযায়ী সারসংক্ষেপ, বিনিয়োগকারী স্টেটমেন্ট (CSV + প্রিন্ট)
- **সতর্কতা** — খাবার কমে গেলে, টিকার তারিখ কাছে এলে, কাজ বাকি থাকলে ড্যাশবোর্ডে দেখায়
- **বাংলা + English** টগল, বাংলা সংখ্যা (১২৩) অপশন, ৳ টাকার ফরম্যাট
- **প্রোডাকশন মোড** — প্রথমবার খুললে একদম খালি; কোনো নমুনা/ভুয়া হিসাব নেই। ড্যাশবোর্ডের সেটআপ চেকলিস্ট ধরে আসল তথ্য যোগ করুন
- **Supabase রেডি** — env দিলেই লাইভ ডাটাবেসে সিঙ্ক; না দিলে ডাটা এই ডিভাইসেই সংরক্ষিত থাকে (ব্যাজে সেটাই লেখা থাকে), JSON ব্যাকআপ/রিস্টোর আছে


## অনুমতি / Permissions

| কাজ / Action | মালিক/অ্যাডমিন (Owner/Admin) | বিনিয়োগকারী (Investor) |
|---|---|---|
| ড্যাশবোর্ড, সব ১৭ মডিউল, রিপোর্ট, সেটিংস দেখা | ✅ | ✅ সব দেখতে পারেন |
| CSV ডাউনলোড / প্রিন্ট / JSON ব্যাকআপ ডাউনলোড | ✅ | ✅ |
| রেকর্ড যোগ / সম্পাদনা / মুছে ফেলা | ✅ | ❌ |
| সেটিংস পরিবর্তন, ব্যাকআপ রিস্টোর, সব ডাটা মুছুন | ✅ | ❌ |
| Supabase সিঙ্ক (পুশ/পুল) | ✅ | ❌ |

রোল আর নিজে বেছে নেওয়া যায় না: অ্যাডমিন = deploy-এর সময় সেট করা অ্যাডমিন Gmail (`VITE_ADMIN_EMAILS`) অথবা `profiles.role = 'admin'`; বাকি সব লগইন করা ইউজার = বিনিয়োগকারী (শুধু দেখা)। `#/fijir` রুটটা শুধু প্রবেশপথ — **রুট লুকানো নিরাপত্তা নয়**; আসল সুরক্ষা Supabase Auth + RLS (`02_rls.sql`, `03_public_stats.sql`)। Supabase connect না হওয়া পর্যন্ত `#/fijir`-এ এই ডিভাইসের জন্য অ্যাডমিন পিন সেট করে ঢুকতে হয় (hash করে রাখা, শুধু এই ডিভাইসে)। স্টোর-লেভেলেও গার্ড আছে — অ্যাডমিন ছাড়া কোনো মিউটেশন (add/update/remove/import/erase/profile edit) চলবে না।

Roles are never self-selected: admin = the deploy-time admin Gmail allowlist (`VITE_ADMIN_EMAILS`) or `profiles.role = 'admin'`; every other signed-in user is an investor (view-only). The `#/fijir` route is only an entry point — **route obscurity is not security**; real protection is Supabase Auth + RLS. Until Supabase is connected, `#/fijir` uses a device-local admin PIN (stored hashed).

## 🚀 লাইভ লঞ্চ চেকলিস্ট / Production launch checklist

1. **Supabase:** নতুন প্রজেক্ট বানিয়ে SQL Editor-এ একে একে `supabase/01_schema.sql`, `supabase/02_rls.sql`, `supabase/03_public_stats.sql`, `supabase/04_avatar.sql` চালান (03-এ `owner@gmail.com` বদলে আসল অ্যাডমিন Gmail বসান)।
2. **Env + অ্যাডমিন Gmail:** হোস্টিংয়ে `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` ও **`VITE_ADMIN_EMAILS=আপনার-admin@gmail.com`** সেট করুন — এই Gmail দিয়েই `#/fijir`-এ অ্যাডমিন লগইন হবে।
3. **Google login:** Supabase **Authentication → Providers → Google** চালু করুন (Google Cloud OAuth client ID/secret বসান), আর **Authentication → URL Configuration**-এ Site URL ও Redirect URL-এ আপনার ডোমেইন (যেমন `https://dropmagnetx420.github.io/Agro-management-/`) যোগ করুন। মোবাইল OTP চাইলে **Authentication → Providers → Phone**-এ SMS provider (Twilio ইত্যাদি) সেট করুন।
4. **ডিপ্লয়:** GitHub-এ পুশ → Vercel import (Vite preset) অথবা GitHub Pages (`gh-pages` ব্রাঞ্চ)। প্রতিটি পুশে অটো ডিপ্লয়।
5. **প্রথম তথ্য:** `#/fijir` দিয়ে অ্যাডমিন হিসেবে ঢুকে ড্যাশবোর্ডের সেটআপ চেকলিস্ট ধরে খামারের তথ্য → বিনিয়োগকারী → গরু/মুরগি → আয়/ব্যয় যোগ করুন। অ্যাপ খালি অবস্থা থেকে শুরু হয়, কোনো নমুনা হিসাব নেই।
6. **সিঙ্ক:** সেটিংস থেকে “Supabase-এ পাঠান” চাপুন; অন্য ডিভাইসে “Supabase থেকে আনুন”।
7. **ব্যাকআপ:** নিয়মিত সেটিংস থেকে JSON ব্যাকআপ ডাউনলোড করে রাখুন।

> ⚠️ আগের সংস্করণের নমুনা হিসাব নতুন প্রোডাকশন স্টোরেজে (`biswas-agro-production-v2`) আনা হয়নি — লাইভ অ্যাপে ভুয়া সংখ্যা থাকা বিপজ্জনক, তাই সবাই পরিষ্কার খালি অবস্থা থেকে শুরু করবেন।

## টেক স্ট্যাক / Stack

Vite · React 19 · TypeScript · Tailwind CSS v4 · Three.js · Supabase (Postgres + Auth + RLS) · Vercel

## লোকালে চালানো / Run locally

```bash
bun install
bun run dev        # http://localhost:5173
bun run build      # production build -> dist/
```

`npm install` / `npm run dev` দিয়েও চলবে।

**রুট:** `#/` পাবলিক হোম · `#/login` Google/ইমেইল/মোবাইল লগইন · `#/app` প্যানেল (বিনিয়োগকারী/দর্শনার্থী শুধু দেখা) · `#/fijir` শুধু মালিক/অ্যাডমিন প্রবেশ (Supabase না থাকলে ডিভাইস পিন)।

## Supabase সেটআপ / Supabase setup

1. [supabase.com](https://supabase.com)-এ নতুন প্রজেক্ট বানান।
2. **SQL Editor**-এ গিয়ে একে একে চালান:
   - `supabase/01_schema.sql` — টেবিল (`farm_records`, `profiles`)
   - `supabase/02_rls.sql` — Row Level Security (অ্যাডমিন = পুরো অ্যাক্সেস, বিনিয়োগকারী = শুধু দেখা, লগইন ছাড়া = আর্থিক ডাটায় কোনো অ্যাক্সেস নেই)
   - `supabase/03_public_stats.sql` — হোম পেজের পাবলিক পরিসংখ্যান (শুধু সংখ্যা, টাকার হিসাব নয়); `owner@gmail.com` বদলে অ্যাডমিন Gmail বসান
   - `supabase/04_avatar.sql` — প্রতিটি ইউজারের নিজের প্রোফাইল ছবি (profiles.avatar_url)
3. **Project Settings → API** থেকে `Project URL` আর `anon public` key নিন।
4. প্রজেক্টের রুটে `.env` ফাইল বানান (`.env.example` দেখুন):

   ```env
   VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR-ANON-PUBLIC-KEY
   VITE_ADMIN_EMAILS=owner@gmail.com
   ```

5. অ্যাপের **সেটিংস** পেজ থেকে “Supabase-এ পাঠান” চাপলেই সব ডেটা ক্লাউডে উঠে যাবে; অন্য ডিভাইসে “Supabase থেকে আনুন” দিয়ে নামানো যাবে।

> **নিরাপত্তা:** `anon` key ফ্রন্টএন্ডে রাখা নিরাপদ, কারণ RLS চালু আছে। `service_role` key কখনোই ফ্রন্টএন্ডে বা `VITE_` env-এ রাখবেন না।

### আসল লগইন (Supabase Auth) — Google / Gmail / মোবাইল

অ্যাপে লগইন তৈরি আছে (`#/login`): **Google**, **ইমেইল+পাসওয়ার্ড** (সাইনআপ + ম্যাজিক লিংক) ও **মোবাইল OTP**। Deploy-এর সময় শুধু এগুলো সেট করুন:

1. **অ্যাডমিন Gmail:** env-এ `VITE_ADMIN_EMAILS=আপনার@gmail.com` (একাধিক হলে কমা দিয়ে)। এই Gmail দিয়ে `#/fijir`-এ ঢুকলেই অ্যাডমিন প্যানেল; অন্য সবাই বিনিয়োগকারী (শুধু দেখা)। চাইলে `profiles` টেবিলেও `role = 'admin'` করা যায়:
   ```sql
   update public.profiles set role = 'admin', approved = true where email = 'owner@gmail.com';
   -- Investor approve (signup alone cannot read farm data):
   update public.profiles set approved = true where email = 'investor@example.com';
   ```
2. **Google provider:** Supabase **Authentication → Providers → Google** enable করুন — Google Cloud Console থেকে OAuth client ID/secret বসান, Supabase-এর দেওয়া callback URL Google-এ authorized redirect হিসেবে যোগ করুন।
3. **Redirect URL:** Supabase **Authentication → URL Configuration**-এ Site URL = আপনার লাইভ ঠিকানা (যেমন `https://dropmagnetx420.github.io/Agro-management-/` বা Vercel ডোমেইন), Redirect URLs-এ একই ঠিকানা `/**`সহ যোগ করুন।
4. **মোবাইল OTP (ঐচ্ছিক):** **Authentication → Providers → Phone** enable করে SMS provider (Twilio/MessageBird ইত্যাদি) সেট করুন; না করলে ফোন ট্যাবে OTP যাবে না।
5. বিনিয়োগকারী ইউজারকে তার রেকর্ডের সাথে যুক্ত করতে (ঐচ্ছিক):
   ```sql
   update public.profiles set investor_id = '<investor-record-uuid>' where email = 'investor@example.com';
   ```

> `#/fijir` রুট লুকানো থাকা নিরাপত্তা নয় — আসল সুরক্ষা Supabase Auth, অ্যাডমিন Gmail allowlist আর RLS। কেউ রুট জানলেও অ্যাডমিন Gmail ছাড়া কিছু বদলাতে পারবে না।

## Vercel ডিপ্লয় / Deploy on Vercel

1. কোড GitHub-এ পুশ করুন (`dropmagnetx420/Agro-management-`)।
2. [vercel.com](https://vercel.com) → **Add New → Project** → রিপোটা import করুন। Framework preset: **Vite** (অটো ধরা পড়বে; `vercel.json` দেওয়াই আছে)।
3. **Environment Variables**-এ যোগ করুন:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_ADMIN_EMAILS` (অ্যাডমিন Gmail)
4. **Deploy** চাপুন। এরপর প্রতিটি `git push`-এ অটো ডিপ্লয় হবে।

Env না দিলেও ডিপ্লয় হবে — তখন ডাটা প্রতিটি ব্রাউজার/ডিভাইসে আলাদা থাকবে (“এই ডিভাইসে সংরক্ষিত”)। বিনিয়োগকারীদের লাইভ ডাটা দেখাতে Supabase env অবশ্যই সেট করুন।

## প্রজেক্ট গঠন / Project structure

```
src/
  App.tsx                 শেল: সাইডবার, টপবার, মোবাইল নেভিগেশন
  components/
    Farm3D.tsx            Three.js ৩ডি খামার (lazy-loaded, WebGL না থাকলে fallback)
    Dashboard.tsx         KPI, চার্ট, সতর্কতা, সাম্প্রতিক লেনদেন
    EntityPage.tsx        জেনেরিক CRUD ইঞ্জিন — সব মডিউল এটা দিয়েই চলে
    InvestorPanel.tsx     বিনিয়োগকারীর নিজের হিসাব
    Reports.tsx           মাসিক P&L, খাত, স্টেটমেন্ট
    Settings.tsx          খামারের তথ্য, ব্যাকআপ, Supabase সিঙ্ক
    Charts.tsx            কাস্টম SVG চার্ট (কোনো চার্ট লাইব্রেরি নেই)
    Home.tsx              পাবলিক হোম — লাইভ খামারের তথ্য
    Login.tsx             Google/ইমেইল/মোবাইল লগইন + /fijir অ্যাডমিন গেট
    ProfileMenu.tsx       হেডার প্রোফাইল (সবাই দেখে, অ্যাডমিন বদলায়)
    Icon.tsx
  lib/
    entities.ts           ১৭ মডিউলের কনফিগ (ফিল্ড, অপশন, বাংলা/English লেবেল)
    store.tsx             স্টেট + localStorage
    supabase.ts           Supabase ক্লায়েন্ট ও সিঙ্ক
    calc.ts               লাভ, অংশ, ROI হিসাব
    i18n.ts, format.ts    ভাষা ও ৳/তারিখ ফরম্যাট
supabase/
  01_schema.sql  02_rls.sql  03_public_stats.sql  04_avatar.sql
```

নতুন মডিউল যোগ করতে শুধু `src/lib/entities.ts`-এ একটা কনফিগ যোগ করলেই হবে — টেবিল, ফর্ম, সার্চ, CSV সব অটো তৈরি হয়ে যাবে।

## লাভ বণ্টনের নিয়ম / Profit sharing rule

মাসিক নিট লাভের **৬০%** বিনিয়োগকারীদের মধ্যে তাদের বিনিয়োগের অংশ অনুযায়ী বণ্টন হয় (বাকি ৪০% খামারের রিজার্ভ/মালিকের)। লাভ বণ্টন ফর্মে “অটো হিসাব করুন” চাপলে অংশ % ও পেআউট নিজে নিজে বসে যায়। নিয়ম বদলাতে `src/components/EntityPage.tsx`-এর `autoCalc`-এর `0.6` গুণক বদলান।

---

FS Foisal Studios · বিশ্বাস এগ্রো


## Security notes (v6 audit)

- **Investor approval gate:** public signup alone cannot read farm records. After an investor signs up, the owner approves them: `update public.profiles set approved = true where email = 'investor@example.com';` (RLS in `02_rls.sql`). Users cannot promote/approve/re-link themselves.
- **Local PIN:** PBKDF2-SHA256 (120k iterations, salted), 5 failed attempts → escalating lockout (5–60 min), session expires after 8 hours. Device lock only — Supabase Auth + RLS is the production boundary.
- **Import/CSV:** backup import is size-capped (5 MB) and schema-validated (allowlisted entities/settings, no prototype pollution); CSV export neutralizes spreadsheet formula injection.
- **Headers:** CSP + referrer policy via `<meta>` (GitHub Pages cannot set headers). On Vercel/Netlify, also set real `Content-Security-Policy`, `X-Content-Type-Options: nosniff`, `Referrer-Policy` headers.
- **Secrets:** only the Supabase `anon` key belongs in the frontend (safe with RLS). Never put `service_role` in `VITE_` env vars.

## ⚡ Performance (v7)

- **Preact compat** replaces react-dom at runtime (Vite alias in `vite.config.ts`):
  vendor chunk ~69 kB → ~8 kB gzip. The app only uses hooks/lazy/Suspense/useId,
  all supported by preact/compat; types still come from `@types/react`.
- **Service worker + PWA manifest** (`public/sw.js`, `public/manifest.webmanifest`):
  hashed assets cache-first, navigations network-first (new deploys show
  immediately, cached shell is offline fallback), fonts cached, Supabase API
  never cached. GitHub Pages cannot set cache headers, so the SW is the
  repeat-visit speed layer. Bump `VERSION` in `sw.js` to force-clear caches.
- **3D farm**: static green hero paints instantly; Three.js (~181 kB gzip)
  then loads right after first paint/idle and fades in — on mobile,
  tablet and desktop, even on 3G (owner requirement: 3D must show).
  It never blocks first paint; mobile renders lighter (pixel-ratio cap
  1.5, no shadows/antialias, fewer animated objects, pause offscreen).
- **Fonts**: async stylesheet (never blocks first paint), Hind Siliguri +
  Fraunces display only, `display=swap`.
- **Back navigation**: panel pages live in the hash (`#/app/cattle`), so the
  phone/browser Back button walks back through pages; opening a form/modal
  pushes a layer so Back closes it first. A visible ← ফিরে যান / Back pill
  sits at the top-left of the panel header.
