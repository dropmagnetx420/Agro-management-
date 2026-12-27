import type { EntityDef, FieldDef } from './types'

const opt = (rows: [string, string, string][]) => rows.map(([value, bn, en]) => ({ value, bn, en }))

export const SECTORS = opt([
  ['cattle', 'গরু', 'Cattle'],
  ['poultry', 'মুরগি', 'Poultry'],
  ['goat', 'ছাগল', 'Goat'],
  ['crop', 'ফসল', 'Crop'],
  ['fish', 'মাছ', 'Fish'],
  ['other', 'অন্যান্য', 'Other'],
])
export const METHODS = opt([
  ['cash', 'নগদ', 'Cash'],
  ['bkash', 'বিকাশ', 'bKash'],
  ['nagad', 'নগদ (Nagad)', 'Nagad'],
  ['rocket', 'রকেট', 'Rocket'],
  ['bank', 'ব্যাংক', 'Bank'],
])
const sector: FieldDef = { key: 'sector', bn: 'খাত', en: 'Sector', type: 'select', options: SECTORS, table: true, required: true }
const method: FieldDef = { key: 'method', bn: 'পেমেন্ট মাধ্যম', en: 'Payment method', type: 'select', options: METHODS, table: true }
const date: FieldDef = { key: 'date', bn: 'তারিখ', en: 'Date', type: 'date', table: true, required: true }
const amount: FieldDef = { key: 'amount', bn: 'পরিমাণ (টাকা)', en: 'Amount (BDT)', type: 'money', table: true, required: true }
const note: FieldDef = { key: 'note', bn: 'নোট', en: 'Note', type: 'textarea' }
const qty: FieldDef = { key: 'qty', bn: 'পরিমাণ', en: 'Quantity', type: 'number', table: true, step: 'any' }
const unit: FieldDef = {
  key: 'unit', bn: 'একক', en: 'Unit', type: 'select', table: true,
  options: opt([['kg', 'কেজি', 'kg'], ['litre', 'লিটার', 'Litre'], ['pcs', 'টি', 'Pieces'], ['bag', 'বস্তা', 'Bag'], ['maund', 'মন', 'Maund'], ['head', 'টি (প্রাণী)', 'Head']]),
}
const statusActive: FieldDef = {
  key: 'status', bn: 'অবস্থা', en: 'Status', type: 'select', table: true,
  options: opt([['active', 'সক্রিয়', 'Active'], ['inactive', 'নিষ্ক্রিয়', 'Inactive']]),
}

export const ENTITIES: EntityDef[] = [
  {
    key: 'cattle', bn: 'গরু', en: 'Cattle', icon: 'cow', group: 'livestock',
    searchKeys: ['name', 'tag', 'breed'], totalKey: 'purchasePrice', totalBn: 'মোট ক্রয়মূল্য', totalEn: 'Total purchase value',
    fields: [
      { key: 'name', bn: 'নাম', en: 'Name', type: 'text', table: true, required: true },
      { key: 'tag', bn: 'ট্যাগ নম্বর', en: 'Tag no.', type: 'text', table: true },
      { key: 'breed', bn: 'জাত', en: 'Breed', type: 'text', table: true },
      { key: 'ageMonths', bn: 'বয়স (মাস)', en: 'Age (months)', type: 'number' },
      { key: 'weightKg', bn: 'ওজন (কেজি)', en: 'Weight (kg)', type: 'number', table: true, step: 'any' },
      { key: 'purchasePrice', bn: 'ক্রয়মূল্য (টাকা)', en: 'Purchase price (BDT)', type: 'money', table: true },
      { key: 'purchaseDate', bn: 'কেনার তারিখ', en: 'Purchase date', type: 'date' },
      { key: 'milkPerDay', bn: 'দুধ/দিন (লিটার)', en: 'Milk/day (L)', type: 'number', table: true, step: 'any' },
      { key: 'status', bn: 'অবস্থা', en: 'Status', type: 'select', table: true, options: opt([['milking', 'দুধ দিচ্ছে', 'Milking'], ['pregnant', 'গর্ভবতী', 'Pregnant'], ['fattening', 'মোটাতাজা', 'Fattening'], ['calf', 'বাছুর', 'Calf'], ['sick', 'অসুস্থ', 'Sick'], ['sold', 'বিক্রি হয়েছে', 'Sold']]) },
      { key: 'health', bn: 'স্বাস্থ্য নোট', en: 'Health note', type: 'textarea' },
    ],
  },
  {
    key: 'poultry', bn: 'মুরগি', en: 'Poultry', icon: 'egg', group: 'livestock',
    searchKeys: ['batch', 'breed'], totalKey: 'quantity', totalBn: 'মোট মুরগি', totalEn: 'Total birds',
    fields: [
      { key: 'batch', bn: 'ব্যাচের নাম', en: 'Batch name', type: 'text', table: true, required: true },
      { key: 'type', bn: 'ধরন', en: 'Type', type: 'select', table: true, options: opt([['layer', 'লেয়ার', 'Layer'], ['broiler', 'ব্রয়লার', 'Broiler'], ['sonali', 'সোনালি', 'Sonali'], ['duck', 'হাঁস', 'Duck']]) },
      { key: 'breed', bn: 'জাত', en: 'Breed', type: 'text', table: true },
      { key: 'quantity', bn: 'সংখ্যা', en: 'Quantity', type: 'number', table: true, required: true },
      { key: 'ageDays', bn: 'বয়স (দিন)', en: 'Age (days)', type: 'number', table: true },
      { key: 'mortality', bn: 'মৃত্যু (মোট)', en: 'Mortality (total)', type: 'number' },
      { key: 'feedPerDayKg', bn: 'খাবার/দিন (কেজি)', en: 'Feed/day (kg)', type: 'number', step: 'any' },
      { key: 'eggsPerDay', bn: 'ডিম/দিন', en: 'Eggs/day', type: 'number', table: true },
      { key: 'startDate', bn: 'শুরুর তারিখ', en: 'Start date', type: 'date' },
      { key: 'status', bn: 'অবস্থা', en: 'Status', type: 'select', table: true, options: opt([['active', 'চলমান', 'Active'], ['sold', 'বিক্রি হয়েছে', 'Sold'], ['closed', 'বন্ধ', 'Closed']]) },
      note,
    ],
  },
  {
    key: 'goats', bn: 'ছাগল', en: 'Goats', icon: 'goat', group: 'livestock',
    searchKeys: ['name', 'tag', 'breed'], totalKey: 'purchasePrice', totalBn: 'মোট ক্রয়মূল্য', totalEn: 'Total purchase value',
    fields: [
      { key: 'name', bn: 'নাম', en: 'Name', type: 'text', table: true, required: true },
      { key: 'tag', bn: 'ট্যাগ নম্বর', en: 'Tag no.', type: 'text', table: true },
      { key: 'breed', bn: 'জাত', en: 'Breed', type: 'text', table: true, placeholder: 'Black Bengal' },
      { key: 'ageMonths', bn: 'বয়স (মাস)', en: 'Age (months)', type: 'number' },
      { key: 'weightKg', bn: 'ওজন (কেজি)', en: 'Weight (kg)', type: 'number', table: true, step: 'any' },
      { key: 'purchasePrice', bn: 'ক্রয়মূল্য (টাকা)', en: 'Purchase price (BDT)', type: 'money', table: true },
      { key: 'purchaseDate', bn: 'কেনার তারিখ', en: 'Purchase date', type: 'date' },
      { key: 'milkPerDay', bn: 'দুধ/দিন (লিটার)', en: 'Milk/day (L)', type: 'number', table: true, step: 'any' },
      { key: 'status', bn: 'অবস্থা', en: 'Status', type: 'select', table: true, options: opt([['active', 'সক্রিয়', 'Active'], ['milking', 'দুধ দিচ্ছে', 'Milking'], ['pregnant', 'গর্ভবতী', 'Pregnant'], ['fattening', 'মোটাতাজা', 'Fattening'], ['kid', 'বাচ্চা', 'Kid'], ['sick', 'অসুস্থ', 'Sick'], ['sold', 'বিক্রি হয়েছে', 'Sold']]) },
      { key: 'health', bn: 'স্বাস্থ্য নোট', en: 'Health note', type: 'textarea' },
    ],
  },
  {
    key: 'production', bn: 'উৎপাদন', en: 'Production', icon: 'milk', group: 'livestock',
    searchKeys: ['item'], totalKey: 'value', totalBn: 'মোট উৎপাদন মূল্য', totalEn: 'Total production value',
    fields: [
      date,
      { key: 'item', bn: 'পণ্য', en: 'Item', type: 'select', table: true, required: true, options: opt([['milk', 'গরুর দুধ', 'Cow milk'], ['goatMilk', 'ছাগলের দুধ', 'Goat milk'], ['egg', 'ডিম', 'Eggs'], ['meat', 'মাংস', 'Meat'], ['crop', 'ফসল', 'Crop'], ['fish', 'মাছ', 'Fish'], ['manure', 'সার (গোবর)', 'Manure']]) },
      sector, qty, unit,
      { key: 'unitPrice', bn: 'একক দাম (টাকা)', en: 'Unit price (BDT)', type: 'money', table: true },
      { key: 'value', bn: 'মোট মূল্য (টাকা)', en: 'Total value (BDT)', type: 'money', table: true },
      note,
    ],
  },
  {
    key: 'inventory', bn: 'খাবার ও মজুদ', en: 'Feed & Inventory', icon: 'box', group: 'livestock',
    searchKeys: ['item', 'supplier'], totalKey: 'stock', totalBn: 'মোট মজুদ (একক মিশ্র)', totalEn: 'Total stock (mixed units)',
    fields: [
      { key: 'item', bn: 'পণ্যের নাম', en: 'Item', type: 'text', table: true, required: true },
      { key: 'category', bn: 'ক্যাটাগরি', en: 'Category', type: 'select', table: true, options: opt([['feed', 'খাবার', 'Feed'], ['medicine', 'ওষুধ', 'Medicine'], ['seed', 'বীজ', 'Seed'], ['fertilizer', 'সার', 'Fertilizer'], ['equipment', 'সরঞ্জাম', 'Equipment'], ['other', 'অন্যান্য', 'Other']]) },
      { key: 'stock', bn: 'মজুদ', en: 'Stock', type: 'number', table: true, step: 'any', required: true },
      unit,
      { key: 'reorderLevel', bn: 'সতর্ক মাত্রা', en: 'Reorder level', type: 'number', table: true, step: 'any' },
      { key: 'supplier', bn: 'সরবরাহকারী', en: 'Supplier', type: 'text', table: true },
      note,
    ],
  },
  {
    key: 'purchases', bn: 'কেনা', en: 'Purchases', icon: 'cart', group: 'money',
    searchKeys: ['item', 'supplier'], totalKey: 'amount', totalBn: 'মোট কেনা', totalEn: 'Total purchases',
    fields: [
      date,
      { key: 'item', bn: 'কী কেনা হলো', en: 'Item', type: 'text', table: true, required: true },
      sector, qty, unit, amount,
      { key: 'supplier', bn: 'বিক্রেতা/সরবরাহকারী', en: 'Supplier', type: 'text', table: true },
      method, note,
    ],
  },
  {
    key: 'sales', bn: 'বেচা', en: 'Sales', icon: 'tag', group: 'money',
    searchKeys: ['item', 'buyer'], totalKey: 'amount', totalBn: 'মোট বিক্রি', totalEn: 'Total sales',
    fields: [
      date,
      { key: 'item', bn: 'কী বিক্রি হলো', en: 'Item', type: 'text', table: true, required: true },
      sector, qty, unit, amount,
      { key: 'buyer', bn: 'ক্রেতা', en: 'Buyer', type: 'text', table: true },
      method, note,
    ],
  },
  {
    key: 'income', bn: 'আয়', en: 'Income', icon: 'trendUp', group: 'money',
    searchKeys: ['source'], totalKey: 'amount', totalBn: 'মোট আয়', totalEn: 'Total income',
    fields: [
      date,
      { key: 'source', bn: 'আয়ের উৎস', en: 'Source', type: 'text', table: true, required: true },
      sector, amount, method, note,
    ],
  },
  {
    key: 'expenses', bn: 'ব্যয় / খরচ', en: 'Expenses', icon: 'trendDown', group: 'money',
    searchKeys: ['category', 'note'], totalKey: 'amount', totalBn: 'মোট ব্যয়', totalEn: 'Total expenses',
    fields: [
      date,
      { key: 'category', bn: 'খরচের ধরন', en: 'Category', type: 'select', table: true, required: true, options: opt([['feed', 'খাবার', 'Feed'], ['medicine', 'ওষুধ/চিকিৎসা', 'Medicine'], ['labour', 'শ্রমিক/বেতন', 'Labour & salary'], ['transport', 'পরিবহন', 'Transport'], ['electricity', 'বিদ্যুৎ', 'Electricity'], ['rent', 'ভাড়া', 'Rent'], ['maintenance', 'মেরামত', 'Maintenance'], ['other', 'অন্যান্য', 'Other']]) },
      sector, amount, method, note,
    ],
  },
  {
    key: 'investors', bn: 'বিনিয়োগকারী', en: 'Investors', icon: 'users', group: 'investor',
    searchKeys: ['name', 'phone', 'email'],
    fields: [
      { key: 'name', bn: 'নাম', en: 'Name', type: 'text', table: true, required: true },
      { key: 'phone', bn: 'মোবাইল', en: 'Phone', type: 'tel', table: true },
      { key: 'email', bn: 'ইমেইল', en: 'Email', type: 'email', table: true },
      { key: 'address', bn: 'ঠিকানা', en: 'Address', type: 'text' },
      { key: 'joinDate', bn: 'যোগদানের তারিখ', en: 'Join date', type: 'date', table: true },
      statusActive, note,
    ],
  },
  {
    key: 'investments', bn: 'বিনিয়োগ', en: 'Investments', icon: 'coins', group: 'investor',
    searchKeys: ['note'], totalKey: 'amount', totalBn: 'মোট বিনিয়োগ', totalEn: 'Total investment',
    fields: [
      { key: 'investorId', bn: 'বিনিয়োগকারী', en: 'Investor', type: 'ref', refEntity: 'investors', refLabel: 'name', table: true, required: true },
      amount, date, method, sector,
      { key: 'agreement', bn: 'চুক্তির নোট', en: 'Agreement note', type: 'textarea' },
    ],
  },
  {
    key: 'distributions', bn: 'লাভ বণ্টন', en: 'Profit Distribution', icon: 'pie', group: 'investor',
    searchKeys: ['period'], totalKey: 'payout', totalBn: 'মোট বণ্টন', totalEn: 'Total distributed',
    fields: [
      { key: 'investorId', bn: 'বিনিয়োগকারী', en: 'Investor', type: 'ref', refEntity: 'investors', refLabel: 'name', table: true, required: true },
      { key: 'period', bn: 'সময়কাল (যেমন 2026-11)', en: 'Period (e.g. 2026-11)', type: 'text', table: true, required: true },
      { key: 'totalProfit', bn: 'ওই সময়ের মোট লাভ (টাকা)', en: 'Total profit for period (BDT)', type: 'money', table: true },
      { key: 'sharePct', bn: 'অংশ %', en: 'Share %', type: 'number', table: true, step: 'any' },
      { key: 'payout', bn: 'পেআউট (টাকা)', en: 'Payout (BDT)', type: 'money', table: true, required: true },
      { key: 'status', bn: 'অবস্থা', en: 'Status', type: 'select', table: true, options: opt([['pending', 'বাকি', 'Pending'], ['paid', 'পরিশোধিত', 'Paid']]) },
      date, method, note,
    ],
  },
  {
    key: 'employees', bn: 'কর্মী', en: 'Employees', icon: 'briefcase', group: 'ops',
    searchKeys: ['name', 'role', 'phone'], totalKey: 'salary', totalBn: 'মাসিক বেতন মোট', totalEn: 'Total monthly salary',
    fields: [
      { key: 'name', bn: 'নাম', en: 'Name', type: 'text', table: true, required: true },
      { key: 'role', bn: 'পদ', en: 'Role', type: 'text', table: true },
      { key: 'phone', bn: 'মোবাইল', en: 'Phone', type: 'tel', table: true },
      { key: 'salary', bn: 'বেতন (টাকা/মাস)', en: 'Salary (BDT/month)', type: 'money', table: true },
      { key: 'joinDate', bn: 'যোগদানের তারিখ', en: 'Join date', type: 'date' },
      statusActive, note,
    ],
  },
  {
    key: 'tasks', bn: 'কাজ', en: 'Tasks', icon: 'check', group: 'ops',
    searchKeys: ['title', 'assignee'],
    fields: [
      { key: 'title', bn: 'কাজের বিবরণ', en: 'Task', type: 'text', table: true, required: true },
      { key: 'assignee', bn: 'দায়িত্বে', en: 'Assignee', type: 'ref', refEntity: 'employees', refLabel: 'name', table: true },
      { key: 'dueDate', bn: 'শেষ তারিখ', en: 'Due date', type: 'date', table: true },
      { key: 'priority', bn: 'গুরুত্ব', en: 'Priority', type: 'select', table: true, options: opt([['high', 'বেশি', 'High'], ['medium', 'মাঝারি', 'Medium'], ['low', 'কম', 'Low']]) },
      { key: 'status', bn: 'অবস্থা', en: 'Status', type: 'select', table: true, options: opt([['pending', 'বাকি', 'Pending'], ['doing', 'চলছে', 'In progress'], ['done', 'শেষ', 'Done']]) },
      note,
    ],
  },
  {
    key: 'health', bn: 'চিকিৎসা ও টিকা', en: 'Health & Vaccination', icon: 'heart', group: 'ops',
    searchKeys: ['subject', 'treatment', 'vet'], totalKey: 'cost', totalBn: 'মোট চিকিৎসা খরচ', totalEn: 'Total treatment cost',
    fields: [
      { key: 'subject', bn: 'গরু/ব্যাচ', en: 'Animal / batch', type: 'text', table: true, required: true },
      { key: 'treatment', bn: 'টিকা/চিকিৎসা', en: 'Vaccine / treatment', type: 'text', table: true, required: true },
      date,
      { key: 'nextDue', bn: 'পরের তারিখ', en: 'Next due', type: 'date', table: true },
      { key: 'cost', bn: 'খরচ (টাকা)', en: 'Cost (BDT)', type: 'money', table: true },
      { key: 'vet', bn: 'ডাক্তার/ভেট', en: 'Vet', type: 'text', table: true },
      note,
    ],
  },
  {
    key: 'assets', bn: 'সম্পদ', en: 'Assets', icon: 'building', group: 'ops',
    searchKeys: ['name', 'type'], totalKey: 'value', totalBn: 'মোট সম্পদ মূল্য', totalEn: 'Total asset value',
    fields: [
      { key: 'name', bn: 'সম্পদের নাম', en: 'Asset', type: 'text', table: true, required: true },
      { key: 'type', bn: 'ধরন', en: 'Type', type: 'select', table: true, options: opt([['land', 'জমি', 'Land'], ['shed', 'শেড/ঘর', 'Shed'], ['vehicle', 'যানবাহন', 'Vehicle'], ['machine', 'মেশিন', 'Machine'], ['other', 'অন্যান্য', 'Other']]) },
      { key: 'value', bn: 'মূল্য (টাকা)', en: 'Value (BDT)', type: 'money', table: true },
      { key: 'purchaseDate', bn: 'কেনার তারিখ', en: 'Purchase date', type: 'date' },
      { key: 'condition', bn: 'অবস্থা', en: 'Condition', type: 'select', table: true, options: opt([['good', 'ভালো', 'Good'], ['fair', 'মোটামুটি', 'Fair'], ['repair', 'মেরামত দরকার', 'Needs repair']]) },
      note,
    ],
  },
  {
    key: 'loans', bn: 'ঋণ ও বাকি', en: 'Loans & Dues', icon: 'scale', group: 'ops',
    searchKeys: ['party'], totalKey: 'amount', totalBn: 'মোট ঋণ/বাকি', totalEn: 'Total loans/dues',
    fields: [
      { key: 'party', bn: 'কার সাথে', en: 'Party', type: 'text', table: true, required: true },
      { key: 'type', bn: 'ধরন', en: 'Type', type: 'select', table: true, options: opt([['payable', 'আমি দেবো (দেনা)', 'Payable (I owe)'], ['receivable', 'আমি পাবো (পাওনা)', 'Receivable (owed to me)']]) },
      amount,
      { key: 'dueDate', bn: 'শোধের তারিখ', en: 'Due date', type: 'date', table: true },
      { key: 'status', bn: 'অবস্থা', en: 'Status', type: 'select', table: true, options: opt([['open', 'বাকি আছে', 'Open'], ['paid', 'শোধ হয়েছে', 'Settled']]) },
      note,
    ],
  },
]

export const entityByKey = (key: string) => ENTITIES.find((e) => e.key === key)
