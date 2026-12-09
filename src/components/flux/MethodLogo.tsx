export function MethodLogo({ name, src, className = "size-10" }: { name: string; src: string | null; className?: string }) {
  if (src) return <img src={src} alt={`${name} logo`} className={`${className} rounded-xl object-contain bg-foreground p-1`} loading="lazy" />;
  return (
    <span className={`${className} grid place-items-center rounded-xl bg-accent font-bold text-primary-glow`} aria-hidden="true">
      {name.slice(0, 2).toUpperCase()}
    </span>
  );
}
