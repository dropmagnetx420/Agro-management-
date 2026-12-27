# বিশ্বাস এগ্রো — খামার ব্যবস্থাপনা ও বিনিয়োগকারী প্ল্যাটফর্ম

**Biswas Agro — Farm Management & Investor Platform**

গরু-মুরগি, কেনাবেচা, আয়-ব্যয়, খাবারের মজুদ, কর্মী, টিকা, সম্পদ, ঋণ আর বিনিয়োগকারীর লাভ বণ্টন — পুরো খামারের হিসাব এক জায়গায়। বাংলা + English, ৩ডি খামার ভিউসহ।

Everything a mixed cattle + poultry farm needs in one place: livestock, trading, income and expenses, feed stock, staff, vaccination, assets, loans, and automatic investor profit sharing. Bangla + English UI with a live 3D farm scene.

---

## ফিচার / Features

- **৩ডি খামার ড্যাশবোর্ড** — Three.js দিয়ে তৈরি লো-পলি খামার (শেড, সাইলো, পুকুর, গরু, মুরগি), মাউস ঘোরালে প্যারালাক্স
- **অ্যাডমিন প্যানেল** — ১৬টি মডিউল, প্রতিটিতে যোগ/সম্পাদনা/মুছুন, খোঁজা, ফিল্টার, CSV ডাউনলোড, প্রিন্ট
  - গরু · মুরগি · উৎপাদন (দুধ/ডিম) · খাবার ও মজুদ
  - কেনা · বেচা · আয় · ব্যয় (বিকাশ/নগদ/রকেট/ব্যাংকসহ)
  - বিনিয়োগকারী · বিনিয়োগ · লাভ বণ্টন (অংশ অনুযায়ী অটো হিসাব)
  - কর্মী · কাজ · চিকিৎসা ও টিকা · সম্পদ · ঋণ ও বাকি
- **বিনিয়োগকারী প্যানেল** — নিজের বিনিয়োগ, অংশ %, অর্জিত/পরিশোধিত/বাকি লাভ, ROI, মাসিক লাভের চার্ট, পেআউট ইতিহাস
- **রিপোর্ট** — মাসিক লাভ-ক্ষতি, খাত অনুযায়ী সারসংক্ষেপ, বিনিয়োগকারী স্টেটমেন্ট (CSV + প্রিন্ট)
- **সতর্কতা** — খাবার কমে গেলে, টিকার তারিখ কাছে এলে, কাজ বাকি থাকলে ড্যাশবোর্ডে দেখায়
- **বাংলা + English** টগল, বাংলা সংখ্যা (১২৩) অপশন, ৳ টাকার ফরম্যাট
- **ডেমো ডেটা** — রাজশাহীর খামারের মতো বাস্তবসম্মত ১২ মাসের হিসাব আগে থেকেই দেওয়া; ডেটা ব্রাউজারে থাকে (localStorage), JSON ব্যাকআপ/রিস্টোর আছে
- **Supabase রেডি** — env দিলেই ক্লাউড ডেটাবেসে সিঙ্ক; না দিলে ডেমো মোডে চলে

## টেক স্ট্যাক / Stack

Vite · React 19 · TypeScript · Tailwind CSS v4 · Three.js · Supabase (Postgres + Auth + RLS) · Vercel

## লোকালে চালানো / Run locally

```bash
bun install
bun run dev        # http://localhost:5173
bun run build      # production build -> dist/
```

`npm install` / `npm run dev` দিয়েও চলবে।

**ডেমো লগইন:** লগইন স্ক্রিনে “অ্যাডমিন হিসেবে ঢুকুন” বা “বিনিয়োগকারী হিসেবে ঢুকুন” — কোনো পাসওয়ার্ড লাগে না। আসল ব্যবহারে Supabase Auth চালু করুন (নিচে)।

## Supabase সেটআপ / Supabase setup

1. [supabase.com](https://supabase.com)-এ নতুন প্রজেক্ট বানান।
2. **SQL Editor**-এ গিয়ে একে একে চালান:
   - `supabase/01_schema.sql` — টেবিল (`farm_records`, `profiles`)
   - `supabase/02_rls.sql` — Row Level Security (অ্যাডমিন = পুরো অ্যাক্সেস, বিনিয়োগকারী = শুধু দেখা, লগইন ছাড়া = কোনো অ্যাক্সেস নেই)
   - `supabase/03_seed.sql` — ঐচ্ছিক স্টার্টার ডেটা
3. **Project Settings → API** থেকে `Project URL` আর `anon public` key নিন।
4. প্রজেক্টের রুটে `.env` ফাইল বানান (`.env.example` দেখুন):

   ```env
   VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR-ANON-PUBLIC-KEY
   ```

5. অ্যাপের **সেটিংস** পেজ থেকে “Supabase-এ পাঠান” চাপলেই সব ডেটা ক্লাউডে উঠে যাবে; অন্য ডিভাইসে “Supabase থেকে আনুন” দিয়ে নামানো যাবে।

> **নিরাপত্তা:** `anon` key ফ্রন্টএন্ডে রাখা নিরাপদ, কারণ RLS চালু আছে। `service_role` key কখনোই ফ্রন্টএন্ডে বা `VITE_` env-এ রাখবেন না।

### আসল লগইন (Supabase Auth)

ডেমোতে রোল বেছে ঢোকা যায়। প্রোডাকশনে:

1. Supabase **Authentication → Users**-এ অ্যাডমিন ও বিনিয়োগকারীদের ইউজার বানান।
2. প্রথম ইউজারকে অ্যাডমিন করুন:
   ```sql
   update public.profiles set role = 'admin' where email = 'you@example.com';
   ```
3. বিনিয়োগকারী ইউজারকে তার রেকর্ডের সাথে যুক্ত করুন:
   ```sql
   update public.profiles set investor_id = '<investor-record-uuid>' where email = 'investor@example.com';
   ```
4. `src/lib/supabase.ts`-এ `currentProfile()` তৈরি আছে — লগইন স্ক্রিনে `supabase().auth.signInWithPassword(...)` যোগ করে রোল অনুযায়ী প্যানেল দেখালেই হবে। RLS ইতিমধ্যে সার্ভার-সাইডে অ্যাক্সেস আটকে দেয়, তাই ফ্রন্টএন্ড বাইপাস করলেও ডেটা সুরক্ষিত।

## Vercel ডিপ্লয় / Deploy on Vercel

1. কোড GitHub-এ পুশ করুন (`dropmagnetx420/Agro-management-`)।
2. [vercel.com](https://vercel.com) → **Add New → Project** → রিপোটা import করুন। Framework preset: **Vite** (অটো ধরা পড়বে; `vercel.json` দেওয়াই আছে)।
3. **Environment Variables**-এ যোগ করুন:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. **Deploy** চাপুন। এরপর প্রতিটি `git push`-এ অটো ডিপ্লয় হবে।

Env না দিলেও ডিপ্লয় হবে — তখন অ্যাপ ডেমো মোডে চলবে, ডেটা প্রতিটি ব্রাউজারে আলাদা থাকবে।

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
    Login.tsx, Icon.tsx
  lib/
    entities.ts           ১৬ মডিউলের কনফিগ (ফিল্ড, অপশন, বাংলা/English লেবেল)
    seed.ts               ডেমো ডেটা
    store.tsx             স্টেট + localStorage
    supabase.ts           Supabase ক্লায়েন্ট ও সিঙ্ক
    calc.ts               লাভ, অংশ, ROI হিসাব
    i18n.ts, format.ts    ভাষা ও ৳/তারিখ ফরম্যাট
supabase/
  01_schema.sql  02_rls.sql  03_seed.sql
```

নতুন মডিউল যোগ করতে শুধু `src/lib/entities.ts`-এ একটা কনফিগ যোগ করলেই হবে — টেবিল, ফর্ম, সার্চ, CSV সব অটো তৈরি হয়ে যাবে।

## লাভ বণ্টনের নিয়ম / Profit sharing rule

মাসিক নিট লাভের **৬০%** বিনিয়োগকারীদের মধ্যে তাদের বিনিয়োগের অংশ অনুযায়ী বণ্টন হয় (বাকি ৪০% খামারের রিজার্ভ/মালিকের)। লাভ বণ্টন ফর্মে “অটো হিসাব করুন” চাপলে অংশ % ও পেআউট নিজে নিজে বসে যায়। নিয়ম বদলাতে `src/components/EntityPage.tsx`-এর `autoCalc` আর `src/lib/seed.ts`-এর `0.6` গুণক বদলান।

---

FS Foisal Studios · বিশ্বাস এগ্রো
