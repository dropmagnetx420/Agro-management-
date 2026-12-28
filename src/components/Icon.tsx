const PATHS: Record<string, string> = {
  home: 'M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7h-6v7H4a1 1 0 0 1-1-1z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  search: 'M11 5a6 6 0 1 0 0 12 6 6 0 0 0 0-12zm4.5 10.5L21 21',
  back: 'M15 5l-7 7 7 7',
  plus: 'M12 5v14M5 12h14',
  edit: 'M4 20h4L19.5 8.5a2.1 2.1 0 0 0-3-3L5 17zM13.5 6.5l3 3',
  trash: 'M4 7h16M9 7V4h6v3m-8 0l1 13h8l1-13',
  x: 'M6 6l12 12M18 6L6 18',
  check: 'M4 12.5l5 5L20 6.5',
  cow: 'M5 10c-2 0-3-2-2-4 2 0 3 1 4 2h10c1-1 2-2 4-2 1 2 0 4-2 4v6H7v-6zM8 20v-4m8 4v-4M9.5 13h.01M14.5 13h.01',
  chicken: 'M8 20c-3 0-5-2.5-5-6 0-2 1-3.5 2.5-4.5C6 6 8.5 4 11 4c1 0 2 .5 2.5 1.5L17 4l-1.5 3c1.8 1 3 3 3 5.5 0 4-3 7.5-7 7.5H8zM9 20v-3m5 3v-3',
  goat: 'M7 4c-2-1-4 0-4 2 2 0 3 .5 4 1.5V14a5 5 0 0 0 10 0V7.5C18 6.5 19 6 21 6c0-2-2-3-4-2l-2 3H9zM9 20v-3m6 3v-3M10 12h.01M14 12h.01',
  duck: 'M4 16c4 3 10 3 14-1l3-2-4-1c.5-3-1-6-4-6-2.5 0-4 2-4 4-3 0-5 2-5 6zM14 9h.01',
  milk: 'M9 3h6M10 3v4l-2 3v11h8V10l-2-3V3M8 14h8',
  feed: 'M5 21V9l7-5 7 5v12H5zM9 21v-6h6v6M12 4v5',
  cart: 'M3 4h2l2.5 12h11L21 8H6m3 13a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zm9 0a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
  tag: 'M3 3h8l10 10-8 8L3 11zM7.5 7.5h.01',
  income: 'M12 20V6m0 0l-5 5m5-5l5 5M4 21h16',
  expense: 'M12 4v14m0 0l5-5m-5 5l-5-5M4 21h16',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.8-3.5 3.4-5 6.5-5s5.7 1.5 6.5 5M16 4.5a3.5 3.5 0 0 1 0 6.8M17.5 15.2c2 .6 3.5 2 4 4.8',
  invest: 'M4 19V9m6 10V5m6 14v-8m5 8H3',
  payout: 'M12 3v18M7 7.5C7 5.6 9.2 4.5 12 4.5s5 1.3 5 3.2c0 4.6-10 2.4-10 7 0 1.9 2.2 3.3 5 3.3s5-1.3 5-3.2',
  worker: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4.2-6 8-6s7 2 8 6',
  task: 'M5 4h14v17H5zM9 4a3 3 0 0 1 6 0M9 12l2 2 4-4',
  health: 'M12 21C6 16.5 3 13 3 9.3A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 9 3.3C21 13 18 16.5 12 21zM7 12h3l1.5-3 2 5L15 12h2',
  heart: 'M12 21C6 16.5 3 13 3 9.3A4.8 4.8 0 0 1 12 6a4.8 4.8 0 0 1 9 3.3C21 13 18 16.5 12 21z',
  alert: 'M12 3L2.5 20h19zM12 10v4m0 3h.01',
  asset: 'M3 21h18M5 21V8l7-5 7 5v13M9.5 21v-6h5v6',
  loan: 'M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM3 10h18M7 15h4',
  report: 'M5 3h14v18H5zM9 17v-5m3.5 5V8M16 17v-8',
  settings: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12a7 7 0 0 0-.1-1.2l2-1.6-2-3.4-2.4 1a7 7 0 0 0-2-1.2L14 3h-4l-.5 2.6a7 7 0 0 0-2 1.2l-2.4-1-2 3.4 2 1.6A7 7 0 0 0 5 12c0 .4 0 .8.1 1.2l-2 1.6 2 3.4 2.4-1a7 7 0 0 0 2 1.2L10 21h4l.5-2.6a7 7 0 0 0 2-1.2l2.4 1 2-3.4-2-1.6c.1-.4.1-.8.1-1.2z',
  bell: 'M6 16v-5a6 6 0 0 1 12 0v5l1.5 3h-15zM10 21a2.2 2.2 0 0 0 4 0',
  download: 'M12 4v11m0 0l-4.5-4.5M12 15l4.5-4.5M4 20h16',
  upload: 'M12 15V4m0 0L7.5 8.5M12 4l4.5 4.5M4 20h16',
  print: 'M7 8V3h10v5M7 17H4V8h16v9h-3m-10-4h10v7H7z',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z',
  leaf: 'M5 19C5 10 11 4 20 4c0 9-6 15-15 15zm0 0c3-6 7-10 12-12',
  sun: 'M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 2v3m0 14v3M2 12h3m14 0h3M4.5 4.5l2 2m11 11l2 2m0-15l-2 2m-11 11l-2 2',
}
export default function Icon({ name, size = 20, className = '' }: { name: string; size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"
      strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={PATHS[name] || PATHS.grid} />
    </svg>
  )
}
