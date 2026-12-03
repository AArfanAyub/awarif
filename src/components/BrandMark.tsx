export function BrandMark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-3">
      <svg
        viewBox="0 0 48 48"
        width={compact ? 32 : 48}
        height={compact ? 32 : 48}
        aria-hidden="true"
        focusable="false"
      >
        <circle cx="24" cy="21" r="13" fill="none" stroke="#B45B3E" strokeWidth="1.3" />
        <path d="M4 40h40" fill="none" stroke="#1C1A17" strokeWidth="1.3" />
      </svg>
      <span className="font-display uppercase tracking-[0.3em] text-ink">
        {compact ? '' : 'AWARIF'}
      </span>
    </span>
  );
}

export function BrandWordmark() {
  return (
    <span className="font-display uppercase tracking-[0.3em] text-ink">AWARIF</span>
  );
}
