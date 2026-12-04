export default function LogoGolfinho({ className = '' }: { className?: string }) {
  return (
    <svg
      className={className}
      width="24"
      height="24"
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M14 45 C15 28, 25 18, 37 18 C45 18, 50 23, 52 29 L56 32 C56 34, 53 35, 49 34 C46 33, 43 32, 40 33 L36 39 C35 40, 33 39, 34 36 L35 32 C28 32, 23 36, 20 43 L24 47 C21 48, 17 47, 15 45 L10 47 C11 44, 12 43, 14 45 Z M27 19 L23 12 C28 12, 32 15, 34 18 Z"
        fill="currentColor"
      />
    </svg>
  )
}
