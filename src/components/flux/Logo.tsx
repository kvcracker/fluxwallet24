export function FluxMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <defs>
        <linearGradient id="fluxg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="var(--primary)" />
          <stop offset="1" stopColor="var(--primary-glow)" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#fluxg)" />
      <path d="M22 16h24v8H31v6h12v8H31v10h-9z" fill="var(--primary-foreground)" />
    </svg>
  );
}

export function FluxLogo() {
  return (
    <span className="inline-flex items-center gap-2 font-extrabold tracking-tight text-lg">
      <FluxMark className="size-8" /> Flux<span className="text-primary-glow">Wallet</span>
    </span>
  );
}
