export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <rect width="28" height="28" rx="8" fill="#173F35" />
        <path d="M8 20 C 8 12, 20 16, 20 8" stroke="#F8F7F2" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeDasharray="0.1 4.2" />
        <circle cx="8" cy="20" r="2.6" fill="#F47B50" />
        <circle cx="20" cy="8" r="2.6" fill="#F8F7F2" />
      </svg>
      <span className="font-display text-xl font-bold tracking-tight text-forest">RotaGo</span>
    </span>
  );
}
