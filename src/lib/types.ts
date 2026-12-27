export type Lang = 'bn' | 'en'
export type Role = 'admin' | 'investor' | 'public'
export type Rec = { id: string; [key: string]: string | number }
export type DataMap = Record<string, Rec[]>

export interface Settings {
  farmName: string
  owner: string
  phone: string
  email: string
  address: string
  about: string
  established: string
  website: string
  photo: string
  currency: string
  lang: Lang
  bnNumerals: boolean
}

export interface AuthUser {
  id: string
  email: string
  phone: string
  name: string
  provider: string
}

/** Non-financial farm snapshot that is safe to show on the public home page. */
export interface PublicStats {
  cattle: number
  chickens: number
  goats: number
  ducks: number
  livestock: number
  todayMilk: number
  todayEggs: number
  investors: number
  updatedAt: string
  profile?: Partial<Settings>
}

export interface AppState {
  data: DataMap
  settings: Settings
}

export type FieldType = 'text' | 'number' | 'money' | 'date' | 'select' | 'textarea' | 'ref' | 'tel' | 'email'

export interface FieldDef {
  key: string
  bn: string
  en: string
  type: FieldType
  options?: { value: string; bn: string; en: string }[]
  refEntity?: string
  refLabel?: string
  required?: boolean
  table?: boolean
  step?: string
  placeholder?: string
}

export interface EntityDef {
  key: string
  bn: string
  en: string
  icon: string
  group: 'livestock' | 'money' | 'investor' | 'ops'
  fields: FieldDef[]
  searchKeys: string[]
  /** field used for the summary total on the page header */
  totalKey?: string
  totalBn?: string
  totalEn?: string
}
