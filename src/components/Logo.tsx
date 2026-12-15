export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
        <rect width="28" height="28" rx="8" fill="#1F3D2B" />
        <path d="M8 20 C 8 12, 20 16, 20 8" stroke="#EEF2EA" strokeWidth="2.2" fill="none" strokeLinecap="round" strokeDasharray="0.1 4.2" />
        <circle cx="8" cy="20" r="2.6" fill="#E8B33A" />
        <circle cx="20" cy="8" r="2.6" fill="#EEF2EA" />
      </svg>
      <span className="font-display text-xl font-bold tracking-tight text-pine">RotaGo</span>
    </span>
  );
}
