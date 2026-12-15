export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <svg width="20" height="26" viewBox="0 0 20 26" aria-hidden="true">
        <path d="M10 25s8-8.3 8-14.5A8 8 0 0 0 2 10.5C2 16.7 10 25 10 25Z" fill="#1F3D2B" />
        <circle cx="10" cy="10.5" r="3" fill="#fff" />
      </svg>
      <span className="font-display text-xl font-bold tracking-tight text-pine">RotaGo</span>
    </span>
  );
}
