import type { CSSProperties } from 'react'

export type IconName = 'music' | 'mixer' | 'clipboard' | 'calendar' | 'capture' | 'timer' | 'github' | 'download' | 'arrow' | 'chevron' | 'play' | 'pause' | 'next' | 'prev' | 'volume' | 'check' | 'close' | 'monitor' | 'copy' | 'text' | 'color' | 'spark'

const paths: Record<Exclude<IconName, 'github'>, React.ReactNode> = {
  music: <><path d="M9 18V5l11-2v13M9 9l11-2"/><ellipse cx="6" cy="18" rx="3" ry="2.5"/><ellipse cx="17" cy="16" rx="3" ry="2.5"/></>,
  mixer: <><path d="M4 7h9m4 0h3M4 17h3m4 0h9M13 4v6M7 14v6"/></>,
  clipboard: <><rect x="6" y="5" width="13" height="16" rx="2"/><rect x="9" y="3" width="7" height="4" rx="1.5"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M7 3v4m10-4v4M3 10h18"/></>,
  capture: <><path d="M8 4H5a1 1 0 0 0-1 1v3m12-4h3a1 1 0 0 1 1 1v3M4 16v3a1 1 0 0 0 1 1h3m12-4v3a1 1 0 0 1-1 1h-3"/><circle cx="12" cy="12" r="4"/></>,
  timer: <><circle cx="12" cy="13" r="8"/><path d="M9 2h6m-3 3V2m0 7v4l3 2"/></>,
  download: <><path d="M12 3v12m-5-5 5 5 5-5M4 17v3h16v-3"/></>,
  arrow: <><path d="M5 19 19 5M8 5h11v11"/></>,
  chevron: <path d="m6 9 6 6 6-6"/>,
  play: <path d="m8 5 11 7-11 7Z" fill="currentColor" stroke="none"/>,
  pause: <><path d="M8 5v14m8-14v14" strokeWidth="3"/></>,
  next: <><path d="m5 5 10 7-10 7Z" fill="currentColor" stroke="none"/><path d="M19 5v14"/></>,
  prev: <><path d="m19 5-10 7 10 7Z" fill="currentColor" stroke="none"/><path d="M5 5v14"/></>,
  volume: <><path d="M3 9h4l5-4v14l-5-4H3Zm13-1a6 6 0 0 1 0 8m2-11a10 10 0 0 1 0 14"/></>,
  check: <path d="m4 12 5 5L20 6"/>,
  close: <path d="m6 6 12 12M18 6 6 18"/>,
  monitor: <><rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/></>,
  copy: <><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M16 8V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h3"/></>,
  text: <path d="M4 6h16M12 6v14m-4 0h8"/>,
  color: <><path d="M4 20 18 6m-3-2 5 5m-9 1 3 3"/><path d="M3 21h4"/></>,
  spark: <path d="m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5Z"/>,
}

export function Icon({ name, size = 20, style }: { name: IconName; size?: number; style?: CSSProperties }) {
  if (name === 'github') return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="currentColor" style={style}><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.85c-2.78.61-3.37-1.18-3.37-1.18-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.89 1.52 2.34 1.08 2.91.83.09-.64.35-1.08.64-1.33-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.65 0 0 .84-.27 2.75 1.02a9.6 9.6 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.38.2 2.4.1 2.65.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.11c0 .27.18.58.69.48A10 10 0 0 0 12 2Z"/></svg>
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" style={style}>{paths[name]}</svg>
}
