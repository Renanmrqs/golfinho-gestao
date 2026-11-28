type IconName =
  | 'dashboard'
  | 'fechamentos'
  | 'despesas'
  | 'contas'
  | 'wave'
  | 'arrow'
  | 'plus'
  | 'alert'
  | 'check'
  | 'install'

export default function Icon({ name, className = '' }: { name: IconName; className?: string }) {
  const paths: Record<IconName, string> = {
    dashboard: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
    fechamentos: 'M7 3v4 M17 3v4 M3 10h18 M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2 M8 15l3 3 5-5',
    despesas: 'M4 5h16v14H4z M4 9h16 M15 14h2',
    contas: 'M6 3h12v18l-3-2-3 2-3-2-3 2z M9 8h6 M9 12h6',
    wave: 'M2 9c4-7 7 7 11 0s7 7 9 0 M2 16c4-7 7 7 11 0s7 7 9 0',
    arrow: 'M5 12h14 M14 7l5 5-5 5',
    plus: 'M12 5v14 M5 12h14',
    alert: 'M12 9v4 M12 17h.01 M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z',
    check: 'M20 6L9 17l-5-5',
    install: 'M12 3v12 M7 10l5 5 5-5 M5 20h14',
  }
  return (
    <svg
      className={className}
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  )
}
