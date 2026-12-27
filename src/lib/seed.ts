import type { AppState, DataMap, Rec } from './types'
import { ENTITIES } from './entities'
import { uid } from './format'

const d = (offsetDays: number) => {
  const t = new Date()
  t.setDate(t.getDate() - offsetDays)
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
}
const monthAgo = (m: number, day = 15) => {
  const t = new Date()
  t.setDate(1)
  t.setMonth(t.getMonth() - m)
  t.setDate(Math.min(day, 28))
  return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`
}
const r = (o: Record<string, string | number>): Rec => ({ id: uid(), ...o })

export function seedState(): AppState {
  const data: DataMap = {}
  for (const e of ENTITIES) data[e.key] = []

  data.cattle = [
    r({ name: 'লালী', tag: 'BA-101', breed: 'Holstein Friesian ক্রস', ageMonths: 52, weightKg: 460, purchasePrice: 185000, purchaseDate: monthAgo(14), milkPerDay: 16, status: 'milking', health: 'সুস্থ, টিকা হালনাগাদ' }),
    r({ name: 'কালী', tag: 'BA-102', breed: 'Holstein Friesian ক্রস', ageMonths: 48, weightKg: 430, purchasePrice: 172000, purchaseDate: monthAgo(13), milkPerDay: 14, status: 'milking', health: 'সুস্থ' }),
    r({ name: 'সোনালি', tag: 'BA-103', breed: 'শাহীওয়াল ক্রস', ageMonths: 44, weightKg: 395, purchasePrice: 148000, purchaseDate: monthAgo(11), milkPerDay: 11, status: 'pregnant', health: 'গর্ভধারণ ৬ মাস' }),
    r({ name: 'রাজা', tag: 'BA-104', breed: 'শাহীওয়াল', ageMonths: 30, weightKg: 380, purchasePrice: 132000, purchaseDate: monthAgo(8), milkPerDay: 0, status: 'fattening', health: 'ঈদ উপলক্ষে মোটাতাজা চলছে' }),
    r({ name: 'ময়না', tag: 'BA-105', breed: 'দেশি ক্রস', ageMonths: 40, weightKg: 340, purchasePrice: 118000, purchaseDate: monthAgo(10), milkPerDay: 9, status: 'milking', health: 'সুস্থ' }),
    r({ name: 'বাহাদুর', tag: 'BA-106', breed: 'Holstein Friesian ক্রস', ageMonths: 26, weightKg: 355, purchasePrice: 125000, purchaseDate: monthAgo(6), milkPerDay: 0, status: 'fattening', health: 'সুস্থ' }),
    r({ name: 'পুতুল', tag: 'BA-107', breed: 'শাহীওয়াল ক্রস', ageMonths: 9, weightKg: 165, purchasePrice: 55000, purchaseDate: monthAgo(4), milkPerDay: 0, status: 'calf', health: 'বাছুর, সুস্থ' }),
    r({ name: 'চাঁদনী', tag: 'BA-108', breed: 'Holstein Friesian ক্রস', ageMonths: 55, weightKg: 475, purchasePrice: 192000, purchaseDate: monthAgo(15), milkPerDay: 17, status: 'milking', health: 'সুস্থ' }),
  ]

  data.poultry = [
    r({ batch: 'লেয়ার ব্যাচ-১', type: 'layer', breed: 'Hy-Line Brown', quantity: 850, ageDays: 210, mortality: 23, feedPerDayKg: 95, eggsPerDay: 720, startDate: monthAgo(7), status: 'active', note: 'ডিম উৎপাদন ভালো চলছে' }),
    r({ batch: 'সোনালি ব্যাচ-৩', type: 'sonali', breed: 'সোনালি', quantity: 1200, ageDays: 62, mortality: 41, feedPerDayKg: 78, eggsPerDay: 0, startDate: d(62), status: 'active', note: 'বিক্রি আগামী মাসে' }),
    r({ batch: 'ব্রয়লার ব্যাচ-৭', type: 'broiler', breed: 'Cobb 500', quantity: 1500, ageDays: 28, mortality: 58, feedPerDayKg: 165, eggsPerDay: 0, startDate: d(28), status: 'active', note: 'ওজন গড় ১.৪ কেজি' }),
    r({ batch: 'হাঁস ব্যাচ-১', type: 'duck', breed: 'খাকি ক্যাম্পবেল', quantity: 220, ageDays: 150, mortality: 9, feedPerDayKg: 26, eggsPerDay: 140, startDate: monthAgo(5), status: 'active', note: 'পুকুরে ছাড়া হয়' }),
  ]

  data.inventory = [
    r({ item: 'ডেইরি ফিড (গরু)', category: 'feed', stock: 1450, unit: 'kg', reorderLevel: 500, supplier: 'আফতাব ফিড ডিলার, রাজশাহী' }),
    r({ item: 'লেয়ার ফিড', category: 'feed', stock: 820, unit: 'kg', reorderLevel: 400, supplier: 'নারিশ ফিড ডিলার' }),
    r({ item: 'ব্রয়লার ফিড', category: 'feed', stock: 310, unit: 'kg', reorderLevel: 500, supplier: 'নারিশ ফিড ডিলার' }),
    r({ item: 'খড়', category: 'feed', stock: 2400, unit: 'kg', reorderLevel: 800, supplier: 'স্থানীয় কৃষক' }),
    r({ item: 'ঘাস (নেপিয়ার)', category: 'feed', stock: 1800, unit: 'kg', reorderLevel: 600, supplier: 'নিজের জমি' }),
    r({ item: 'ভ্যাকসিন (FMD)', category: 'medicine', stock: 18, unit: 'pcs', reorderLevel: 10, supplier: 'উপজেলা প্রাণিসম্পদ অফিস' }),
    r({ item: 'কৃমির ওষুধ', category: 'medicine', stock: 6, unit: 'pcs', reorderLevel: 10, supplier: 'রাজশাহী ভেট ফার্মেসি' }),
    r({ item: 'ইউরিয়া সার', category: 'fertilizer', stock: 12, unit: 'bag', reorderLevel: 5, supplier: 'বিসিআইসি ডিলার' }),
  ]

  const investors = [
    r({ name: 'মো. আব্দুল করিম', phone: '01712-345678', email: 'karim@example.com', address: 'রাজশাহী সদর', joinDate: monthAgo(12), status: 'active', note: 'প্রথম বিনিয়োগকারী' }),
    r({ name: 'ফাতেমা বেগম', phone: '01819-876543', email: 'fatema@example.com', address: 'পবা, রাজশাহী', joinDate: monthAgo(10), status: 'active', note: '' }),
    r({ name: 'ইঞ্জি. রফিকুল ইসলাম', phone: '01915-112233', email: 'rafiq@example.com', address: 'ঢাকা, মিরপুর', joinDate: monthAgo(9), status: 'active', note: 'প্রবাসী, ব্যাংকে পেআউট' }),
    r({ name: 'শাহনাজ পারভীন', phone: '01617-445566', email: 'shahnaz@example.com', address: 'চাঁপাইনবাবগঞ্জ', joinDate: monthAgo(7), status: 'active', note: '' }),
    r({ name: 'মো. জাহিদ হাসান', phone: '01516-778899', email: 'zahid@example.com', address: 'নাটোর', joinDate: monthAgo(5), status: 'active', note: '' }),
  ]
  data.investors = investors
  data.investments = [
    r({ investorId: investors[0].id, amount: 800000, date: monthAgo(12), method: 'bank', sector: 'cattle', agreement: 'লাভের অংশ বিনিয়োগ অনুপাতে, মাসিক বণ্টন' }),
    r({ investorId: investors[1].id, amount: 500000, date: monthAgo(10), method: 'bank', sector: 'poultry', agreement: 'লাভের অংশ বিনিয়োগ অনুপাতে' }),
    r({ investorId: investors[2].id, amount: 1000000, date: monthAgo(9), method: 'bank', sector: 'cattle', agreement: 'লাভের অংশ বিনিয়োগ অনুপাতে, ত্রৈমাসিক রিপোর্ট' }),
    r({ investorId: investors[3].id, amount: 400000, date: monthAgo(7), method: 'bkash', sector: 'poultry', agreement: 'লাভের অংশ বিনিয়োগ অনুপাতে' }),
    r({ investorId: investors[4].id, amount: 300000, date: monthAgo(5), method: 'cash', sector: 'other', agreement: 'লাভের অংশ বিনিয়োগ অনুপাতে' }),
    r({ investorId: investors[0].id, amount: 200000, date: monthAgo(4), method: 'bank', sector: 'cattle', agreement: 'অতিরিক্ত বিনিয়োগ — নতুন গরু কেনা' }),
  ]

  data.employees = [
    r({ name: 'মো. সেলিম রেজা', role: 'খামার ম্যানেজার', phone: '01720-111222', salary: 28000, joinDate: monthAgo(14), status: 'active' }),
    r({ name: 'আব্দুল হামিদ', role: 'গরু পরিচর্যা', phone: '01820-333444', salary: 18000, joinDate: monthAgo(12), status: 'active' }),
    r({ name: 'রুবেল হোসেন', role: 'মুরগি পরিচর্যা', phone: '01920-555666', salary: 17000, joinDate: monthAgo(9), status: 'active' }),
    r({ name: 'মর্জিনা খাতুন', role: 'দুধ ও পরিষ্কার', phone: '01620-777888', salary: 15000, joinDate: monthAgo(8), status: 'active' }),
    r({ name: 'টুটুল মিয়া', role: 'নৈশ প্রহরী', phone: '01520-999000', salary: 14000, joinDate: monthAgo(6), status: 'active' }),
  ]

  // 12 months of income / expense so charts and reports look alive.
  const income: Rec[] = []
  const expenses: Rec[] = []
  const production: Rec[] = []
  const sales: Rec[] = []
  const purchases: Rec[] = []
  for (let m = 11; m >= 0; m--) {
    const growth = 1 + (11 - m) * 0.035
    const wave = 1 + Math.sin(m * 1.3) * 0.08
    const milk = Math.round(128000 * growth * wave)
    const egg = Math.round(96000 * growth * (1 + Math.cos(m) * 0.06))
    const meat = m % 3 === 0 ? Math.round(145000 * growth) : Math.round(38000 * growth)
    const crop = m % 4 === 1 ? Math.round(72000 * growth) : Math.round(12000 * growth)
    income.push(
      r({ date: monthAgo(m, 26), source: 'দুধ বিক্রি', sector: 'cattle', amount: milk, method: 'bkash', note: 'মাসিক মোট' }),
      r({ date: monthAgo(m, 27), source: 'ডিম বিক্রি', sector: 'poultry', amount: egg, method: 'cash', note: 'মাসিক মোট' }),
      r({ date: monthAgo(m, 20), source: m % 3 === 0 ? 'গরু/মুরগি বিক্রি' : 'মুরগি বিক্রি', sector: m % 3 === 0 ? 'cattle' : 'poultry', amount: meat, method: 'bank', note: '' }),
      r({ date: monthAgo(m, 18), source: 'ফসল ও অন্যান্য বিক্রি', sector: 'crop', amount: crop, method: 'cash', note: '' }),
    )
    expenses.push(
      r({ date: monthAgo(m, 5), category: 'feed', sector: 'cattle', amount: Math.round(88000 * growth), method: 'bank', note: 'ডেইরি ফিড ও খড়' }),
      r({ date: monthAgo(m, 6), category: 'feed', sector: 'poultry', amount: Math.round(76000 * growth), method: 'bank', note: 'লেয়ার ও ব্রয়লার ফিড' }),
      r({ date: monthAgo(m, 28), category: 'labour', sector: 'other', amount: 92000, method: 'cash', note: 'কর্মীদের বেতন' }),
      r({ date: monthAgo(m, 12), category: 'medicine', sector: 'cattle', amount: Math.round(9500 * wave), method: 'cash', note: 'টিকা ও ওষুধ' }),
      r({ date: monthAgo(m, 15), category: 'electricity', sector: 'other', amount: Math.round(8200 * wave), method: 'bkash', note: 'বিদ্যুৎ বিল' }),
      r({ date: monthAgo(m, 16), category: 'transport', sector: 'other', amount: Math.round(11000 * growth), method: 'cash', note: 'খাবার আনা ও পণ্য পাঠানো' }),
      r({ date: monthAgo(m, 22), category: 'other', sector: 'crop', amount: Math.round(14000 * wave), method: 'cash', note: 'সার ও বীজ' }),
    )
    production.push(
      r({ date: monthAgo(m, 26), item: 'milk', sector: 'cattle', qty: Math.round(milk / 62), unit: 'litre', unitPrice: 62, value: milk, note: 'মাসিক মোট' }),
      r({ date: monthAgo(m, 27), item: 'egg', sector: 'poultry', qty: Math.round(egg / 11), unit: 'pcs', unitPrice: 11, value: egg, note: 'মাসিক মোট' }),
    )
  }
  // recent daily production + trading
  production.push(
    r({ date: d(0), item: 'milk', sector: 'cattle', qty: 67, unit: 'litre', unitPrice: 62, value: 4154, note: 'আজকের দুধ' }),
    r({ date: d(0), item: 'egg', sector: 'poultry', qty: 858, unit: 'pcs', unitPrice: 11, value: 9438, note: 'আজকের ডিম' }),
    r({ date: d(1), item: 'milk', sector: 'cattle', qty: 65, unit: 'litre', unitPrice: 62, value: 4030, note: '' }),
    r({ date: d(1), item: 'egg', sector: 'poultry', qty: 842, unit: 'pcs', unitPrice: 11, value: 9262, note: '' }),
  )
  sales.push(
    r({ date: d(1), item: 'দুধ — হোটেল অর্ডার', sector: 'cattle', qty: 40, unit: 'litre', amount: 2600, buyer: 'রাজশাহী সুইটস', method: 'bkash' }),
    r({ date: d(2), item: 'ডিম — পাইকারি', sector: 'poultry', qty: 2400, unit: 'pcs', amount: 26400, buyer: 'সাহেব বাজার পাইকার', method: 'cash' }),
    r({ date: d(4), item: 'সোনালি মুরগি', sector: 'poultry', qty: 120, unit: 'kg', amount: 45600, buyer: 'স্থানীয় বাজার', method: 'nagad' }),
    r({ date: d(9), item: 'গোবর সার', sector: 'crop', qty: 800, unit: 'kg', amount: 6400, buyer: 'প্রতিবেশী কৃষক', method: 'cash' }),
  )
  purchases.push(
    r({ date: d(3), item: 'ব্রয়লার ফিড', sector: 'poultry', qty: 1000, unit: 'kg', amount: 68500, supplier: 'নারিশ ফিড ডিলার', method: 'bank' }),
    r({ date: d(6), item: 'ডেইরি ফিড', sector: 'cattle', qty: 1500, unit: 'kg', amount: 82500, supplier: 'আফতাব ফিড ডিলার', method: 'bank' }),
    r({ date: d(12), item: 'খড়', sector: 'cattle', qty: 2000, unit: 'kg', amount: 24000, supplier: 'স্থানীয় কৃষক', method: 'cash' }),
  )
  data.income = income
  data.expenses = expenses
  data.production = production
  data.sales = sales
  data.purchases = purchases

  // profit distributions for the last 3 months, split by investment share
  const totalInv = data.investments.reduce((s, i) => s + Number(i.amount), 0)
  const byInvestor = new Map<string, number>()
  for (const i of data.investments) byInvestor.set(String(i.investorId), (byInvestor.get(String(i.investorId)) || 0) + Number(i.amount))
  const distributions: Rec[] = []
  for (let m = 3; m >= 1; m--) {
    const period = monthAgo(m).slice(0, 7)
    const inc = income.filter((x) => String(x.date).startsWith(period)).reduce((s, x) => s + Number(x.amount), 0)
    const exp = expenses.filter((x) => String(x.date).startsWith(period)).reduce((s, x) => s + Number(x.amount), 0)
    const profit = Math.max(inc - exp, 0)
    const investorPool = Math.round(profit * 0.6)
    for (const [invId, amt] of byInvestor) {
      const share = (amt / totalInv) * 100
      distributions.push(r({
        investorId: invId, period, totalProfit: profit, sharePct: Math.round(share * 10) / 10,
        payout: Math.round((investorPool * share) / 100),
        status: m === 1 ? 'pending' : 'paid',
        date: monthAgo(m - 1, 5), method: 'bank', note: 'লাভের ৬০% বিনিয়োগকারীদের মধ্যে বণ্টন',
      }))
    }
  }
  data.distributions = distributions

  data.tasks = [
    r({ title: 'ব্রয়লার ফিড অর্ডার করা', assignee: data.employees[0].id, dueDate: d(-1), priority: 'high', status: 'pending', note: 'মজুদ কমে এসেছে' }),
    r({ title: 'গরুর FMD টিকা দেওয়া', assignee: data.employees[1].id, dueDate: d(-3), priority: 'high', status: 'pending', note: '' }),
    r({ title: 'লেয়ার শেড পরিষ্কার ও জীবাণুনাশক', assignee: data.employees[2].id, dueDate: d(-2), priority: 'medium', status: 'doing', note: '' }),
    r({ title: 'ঘাসের জমিতে সার দেওয়া', assignee: data.employees[3].id, dueDate: d(-5), priority: 'low', status: 'pending', note: '' }),
    r({ title: 'মাসিক হিসাব মেলানো', assignee: data.employees[0].id, dueDate: d(2), priority: 'medium', status: 'done', note: '' }),
  ]

  data.health = [
    r({ subject: 'সব গরু', treatment: 'FMD টিকা', date: monthAgo(5), nextDue: d(-4), cost: 6400, vet: 'ডা. হাসান, উপজেলা প্রাণিসম্পদ', note: '৬ মাস পরপর' }),
    r({ subject: 'লেয়ার ব্যাচ-১', treatment: 'রানীক্ষেত টিকা', date: d(20), nextDue: d(-10), cost: 3800, vet: 'ডা. হাসান', note: '' }),
    r({ subject: 'সোনালি (BA-103)', treatment: 'গর্ভ পরীক্ষা', date: d(14), nextDue: d(-16), cost: 1200, vet: 'ডা. রুমা', note: 'সব ঠিক আছে' }),
    r({ subject: 'সব গরু', treatment: 'কৃমিনাশক', date: d(35), nextDue: d(-25), cost: 2400, vet: 'খামারেই দেওয়া', note: '' }),
  ]

  data.assets = [
    r({ name: 'খামারের জমি (২ বিঘা)', type: 'land', value: 4500000, purchaseDate: monthAgo(24), condition: 'good' }),
    r({ name: 'গরুর শেড', type: 'shed', value: 850000, purchaseDate: monthAgo(18), condition: 'good' }),
    r({ name: 'মুরগির শেড (২টি)', type: 'shed', value: 620000, purchaseDate: monthAgo(16), condition: 'good' }),
    r({ name: 'পিকআপ ভ্যান', type: 'vehicle', value: 950000, purchaseDate: monthAgo(10), condition: 'fair' }),
    r({ name: 'চাফ কাটার মেশিন', type: 'machine', value: 68000, purchaseDate: monthAgo(8), condition: 'good' }),
    r({ name: 'জেনারেটর ১০ কেভিএ', type: 'machine', value: 210000, purchaseDate: monthAgo(7), condition: 'repair', note: 'সার্ভিসিং দরকার' }),
  ]

  data.loans = [
    r({ party: 'নারিশ ফিড ডিলার', type: 'payable', amount: 68500, dueDate: d(-7), status: 'open', note: 'ফিডের বাকি' }),
    r({ party: 'রাজশাহী সুইটস', type: 'receivable', amount: 18400, dueDate: d(-3), status: 'open', note: 'দুধের বিল' }),
    r({ party: 'কৃষি ব্যাংক ঋণ', type: 'payable', amount: 350000, dueDate: monthAgo(-6), status: 'open', note: 'কিস্তি চলমান' }),
  ]

  return {
    data,
    settings: {
      farmName: 'বিশ্বাস এগ্রো',
      owner: 'ফয়সাল',
      phone: '01XXX-XXXXXX',
      address: 'রাজশাহী, বাংলাদেশ',
      currency: 'BDT',
      lang: 'bn',
      bnNumerals: true,
    },
  }
}
