import logo from "@/assets/flux-logo.png.asset.json";

export function FluxMark({ className = "size-9" }: { className?: string }) {
  return (
    <img src={logo.url} width={64} height={64} className={`${className} shrink-0 rounded-lg object-contain`} alt="" aria-hidden="true" />
  );
}

export function FluxLogo() {
  return (
    <span className="inline-flex items-center gap-2 text-lg font-extrabold" aria-label="Flux Wallet">
      <FluxMark className="size-10" /><span>Flux<span className="text-primary-glow">Wallet</span></span>
    </span>
  );
}
