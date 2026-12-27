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
- **অনুমতি (Permission)** — বিনিয়োগকারীরা ড্যাশবোর্ড, সব ১৬ মডিউল, রিপোর্ট ও সেটিংসসহ **সবকিছু দেখতে** পারেন (CSV/প্রিন্টসহ), কিন্তু যোগ/সম্পাদনা/মুছে ফেলা শুধু **মালিক/অ্যাডমিন** করতে পারেন (নিচের টেবিল দেখুন)
- **ডিজাইন** — [bishwasagro.com](https://bishwasagro.com)-এর ব্র্যান্ড কালার: বার্ন্ট অরেঞ্জ `#C2410C` + ওয়ার্ম ক্রিম `#FAF7F2` + স্টোন ইনক `#1C1917` + অ্যাম্বার অ্যাকসেন্ট; দ্রুত লোডিংয়ের জন্য পেজ-ভিত্তিক কোড স্প্লিটিং ও অলস (lazy) ৩ডি সিন
- **রিপোর্ট** — মাসিক লাভ-ক্ষতি, খাত অনুযায়ী সারসংক্ষেপ, বিনিয়োগকারী স্টেটমেন্ট (CSV + প্রিন্ট)
- **সতর্কতা** — খাবার কমে গেলে, টিকার তারিখ কাছে এলে, কাজ বাকি থাকলে ড্যাশবোর্ডে দেখায়
- **বাংলা + English** টগল, বাংলা সংখ্যা (১২৩) অপশন, ৳ টাকার ফরম্যাট
- **প্রোডাকশন মোড** — প্রথমবার খুললে একদম খালি; কোনো নমুনা/ভুয়া হিসাব নেই। ড্যাশবোর্ডের সেটআপ চেকলিস্ট ধরে আসল তথ্য যোগ করুন
- **Supabase রেডি** — env দিলেই লাইভ ডাটাবেসে সিঙ্ক; না দিলে ডাটা এই ডিভাইসেই সংরক্ষিত থাকে (ব্যাজে সেটাই লেখা থাকে), JSON ব্যাকআপ/রিস্টোর আছে


## অনুমতি / Permissions

| কাজ / Action | মালিক/অ্যাডমিন (Owner/Admin) | বিনিয়োগকারী (Investor) |
|---|---|---|
| ড্যাশবোর্ড, সব ১৬ মডিউল, রিপোর্ট, সেটিংস দেখা | ✅ | ✅ সব দেখতে পারেন |
| CSV ডাউনলোড / প্রিন্ট / JSON ব্যাকআপ ডাউনলোড | ✅ | ✅ |
| রেকর্ড যোগ / সম্পাদনা / মুছে ফেলা | ✅ | ❌ |
| সেটিংস পরিবর্তন, ব্যাকআপ রিস্টোর, সব ডাটা মুছুন | ✅ | ❌ |
| Supabase সিঙ্ক (পুশ/পুল) | ✅ | ❌ |

লগইন স্ক্রিনে রোল বেছে ঢোকা যায়, তবে অ্যাপের ভেতরে স্টোর-লেভেলেও গার্ড আছে — বিনিয়োগকারী রোলে কোনো মিউটেশন (add/update/remove/import/reset) চলবে না, বাটন লুকানো থাকুক বা না থাকুক। আসল নিরাপত্তা সার্ভার-সাইডে: `supabase/02_rls.sql`-এর RLS অনুযায়ী অ্যাডমিন = পুরো CRUD, বিনিয়োগকারী = শুধু পড়া (read-only), লগইন ছাড়া = কোনো অ্যাক্সেস নেই। প্রোডাকশনে Supabase Auth চালু করলে (নিচে) এই নিয়ম ডেটাবেসেই প্রয়োগ হবে।

Login is a role picker, but mutations are also guarded at store level — in the investor role no add/update/remove/import/reset can run. Real enforcement is server-side via RLS in `supabase/02_rls.sql` (admin = full CRUD, investor = read-only, anon = no access).

## 🚀 লাইভ লঞ্চ চেকলিস্ট / Production launch checklist

1. **Supabase:** নতুন প্রজেক্ট বানিয়ে SQL Editor-এ `supabase/01_schema.sql`, তারপর `supabase/02_rls.sql` চালান।
2. **Env:** হোস্টিংয়ে (Vercel/GitHub Pages বিল্ডে) `VITE_SUPABASE_URL` ও `VITE_SUPABASE_ANON_KEY` সেট করুন — না হলে ডাটা শুধু ওই ডিভাইসেই থাকবে।
3. **ডিপ্লয়:** GitHub-এ পুশ → Vercel import (Vite preset) অথবা GitHub Pages (`gh-pages` ব্রাঞ্চ)। প্রতিটি পুশে অটো ডিপ্লয়।
4. **প্রথম তথ্য:** অ্যাডমিন হিসেবে ঢুকে ড্যাশবোর্ডের সেটআপ চেকলিস্ট ধরে খামারের তথ্য → বিনিয়োগকারী → গরু/মুরগি → আয়/ব্যয় যোগ করুন। অ্যাপ খালি অবস্থা থেকে শুরু হয়, কোনো নমুনা হিসাব নেই।
5. **সিঙ্ক:** সেটিংস থেকে “Supabase-এ পাঠান” চাপুন; অন্য ডিভাইসে “Supabase থেকে আনুন”।
6. **ব্যাকআপ:** নিয়মিত সেটিংস থেকে JSON ব্যাকআপ ডাউনলোড করে রাখুন।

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

**লগইন:** লগইন স্ক্রিনে “অ্যাডমিন হিসেবে ঢুকুন” বা “বিনিয়োগকারী হিসেবে ঢুকুন” — কোনো পাসওয়ার্ড লাগে না। আসল ব্যবহারে Supabase Auth চালু করুন (নিচে)।

## Supabase সেটআপ / Supabase setup

1. [supabase.com](https://supabase.com)-এ নতুন প্রজেক্ট বানান।
2. **SQL Editor**-এ গিয়ে একে একে চালান:
   - `supabase/01_schema.sql` — টেবিল (`farm_records`, `profiles`)
   - `supabase/02_rls.sql` — Row Level Security (অ্যাডমিন = পুরো অ্যাক্সেস, বিনিয়োগকারী = শুধু দেখা, লগইন ছাড়া = কোনো অ্যাক্সেস নেই)
3. **Project Settings → API** থেকে `Project URL` আর `anon public` key নিন।
4. প্রজেক্টের রুটে `.env` ফাইল বানান (`.env.example` দেখুন):

   ```env
   VITE_SUPABASE_URL=https://YOUR-PROJECT-REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR-ANON-PUBLIC-KEY
   ```

5. অ্যাপের **সেটিংস** পেজ থেকে “Supabase-এ পাঠান” চাপলেই সব ডেটা ক্লাউডে উঠে যাবে; অন্য ডিভাইসে “Supabase থেকে আনুন” দিয়ে নামানো যাবে।

> **নিরাপত্তা:** `anon` key ফ্রন্টএন্ডে রাখা নিরাপদ, কারণ RLS চালু আছে। `service_role` key কখনোই ফ্রন্টএন্ডে বা `VITE_` env-এ রাখবেন না।

### আসল লগইন (Supabase Auth)

বর্তমানে রোল বেছে ঢোকা যায়। পূর্ণ প্রোডাকশন লগইনের জন্য:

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
    Login.tsx, Icon.tsx
  lib/
    entities.ts           ১৬ মডিউলের কনফিগ (ফিল্ড, অপশন, বাংলা/English লেবেল)
    store.tsx             স্টেট + localStorage
    supabase.ts           Supabase ক্লায়েন্ট ও সিঙ্ক
    calc.ts               লাভ, অংশ, ROI হিসাব
    i18n.ts, format.ts    ভাষা ও ৳/তারিখ ফরম্যাট
supabase/
  01_schema.sql  02_rls.sql
```

নতুন মডিউল যোগ করতে শুধু `src/lib/entities.ts`-এ একটা কনফিগ যোগ করলেই হবে — টেবিল, ফর্ম, সার্চ, CSV সব অটো তৈরি হয়ে যাবে।

## লাভ বণ্টনের নিয়ম / Profit sharing rule

মাসিক নিট লাভের **৬০%** বিনিয়োগকারীদের মধ্যে তাদের বিনিয়োগের অংশ অনুযায়ী বণ্টন হয় (বাকি ৪০% খামারের রিজার্ভ/মালিকের)। লাভ বণ্টন ফর্মে “অটো হিসাব করুন” চাপলে অংশ % ও পেআউট নিজে নিজে বসে যায়। নিয়ম বদলাতে `src/components/EntityPage.tsx`-এর `autoCalc`-এর `0.6` গুণক বদলান।

---

FS Foisal Studios · বিশ্বাস এগ্রো
