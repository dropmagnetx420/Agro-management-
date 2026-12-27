/* Light entity metadata for the app shell (sidebar/search).
   Full field definitions live in entities.ts and load lazily
   with the EntityPage chunk, keeping the initial bundle small. */
export interface EntityMeta { key: string; bn: string; en: string; icon: string; group: string }
export const ENTITY_META: EntityMeta[] = [
  { key: 'cattle', bn: 'গরু', en: 'Cattle', icon: 'cow', group: 'livestock' },
  { key: 'poultry', bn: 'মুরগি', en: 'Poultry', icon: 'egg', group: 'livestock' },
  { key: 'goats', bn: 'ছাগল', en: 'Goats', icon: 'goat', group: 'livestock' },
  { key: 'production', bn: 'উৎপাদন', en: 'Production', icon: 'milk', group: 'livestock' },
  { key: 'inventory', bn: 'খাবার ও মজুদ', en: 'Feed & Inventory', icon: 'box', group: 'livestock' },
  { key: 'purchases', bn: 'কেনা', en: 'Purchases', icon: 'cart', group: 'money' },
  { key: 'sales', bn: 'বেচা', en: 'Sales', icon: 'tag', group: 'money' },
  { key: 'income', bn: 'আয়', en: 'Income', icon: 'trendUp', group: 'money' },
  { key: 'expenses', bn: 'ব্যয় / খরচ', en: 'Expenses', icon: 'trendDown', group: 'money' },
  { key: 'investors', bn: 'বিনিয়োগকারী', en: 'Investors', icon: 'users', group: 'investor' },
  { key: 'investments', bn: 'বিনিয়োগ', en: 'Investments', icon: 'coins', group: 'investor' },
  { key: 'distributions', bn: 'লাভ বণ্টন', en: 'Profit Distribution', icon: 'pie', group: 'investor' },
  { key: 'employees', bn: 'কর্মী', en: 'Employees', icon: 'briefcase', group: 'ops' },
  { key: 'tasks', bn: 'কাজ', en: 'Tasks', icon: 'check', group: 'ops' },
  { key: 'health', bn: 'চিকিৎসা ও টিকা', en: 'Health & Vaccination', icon: 'heart', group: 'ops' },
  { key: 'assets', bn: 'সম্পদ', en: 'Assets', icon: 'building', group: 'ops' },
  { key: 'loans', bn: 'ঋণ ও বাকি', en: 'Loans & Dues', icon: 'scale', group: 'ops' },
]
export const ENTITY_KEYS = ENTITY_META.map((e) => e.key)

export const SECTORS = [
  { value: 'cattle', bn: 'গরু', en: 'Cattle' },
  { value: 'poultry', bn: 'মুরগি', en: 'Poultry' },
  { value: 'goat', bn: 'ছাগল', en: 'Goat' },
  { value: 'crop', bn: 'ফসল', en: 'Crop' },
  { value: 'fish', bn: 'মাছ', en: 'Fish' },
  { value: 'other', bn: 'অন্যান্য', en: 'Other' },
]
