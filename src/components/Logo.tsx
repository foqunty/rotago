export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <rect width="28" height="28" rx="8" fill="#0E2A47" />
        <path d="M8 20 C 8 12, 20 16, 20 8" stroke="#EEF3F6" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeDasharray="0.1 4.2" />
        <circle cx="8" cy="20" r="2.6" fill="#F5C518" />
        <circle cx="20" cy="8" r="2.6" fill="#EEF3F6" />
      </svg>
      <span className="font-display text-xl font-bold tracking-tight text-navy">RotaGo</span>
    </span>
  );
}
