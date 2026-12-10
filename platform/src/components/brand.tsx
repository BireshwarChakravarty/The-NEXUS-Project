import Link from "next/link";

/** Logomark: three linked nodes, the "nexus" where deal, client and lease meet. */
export function LogoMark({ size = 22 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect width="24" height="24" rx="6.5" fill="#0a0c10" />
      <path d="M7.5 16.5 12 7.5l4.5 9" stroke="#fff" strokeOpacity=".55" strokeWidth="1.4" strokeLinejoin="round" />
      <path d="M7.5 16.5h9" stroke="#fff" strokeOpacity=".55" strokeWidth="1.4" />
      <circle cx="12" cy="7.5" r="2.1" fill="#fff" />
      <circle cx="7.5" cy="16.5" r="2.1" fill="#fff" />
      <circle cx="16.5" cy="16.5" r="2.1" fill="#7c97ff" />
    </svg>
  );
}

export function Wordmark({ className = "text-[1.05rem]", href = "/", size = 22 }: { className?: string; href?: string | null; size?: number }) {
  const mark = (
    <span className={`inline-flex items-center gap-2 font-semibold tracking-[-0.03em] ${className}`}>
      <LogoMark size={size} />
      Nexus
    </span>
  );
  return href ? (
    <Link href={href} className="inline-flex shrink-0" aria-label="Nexus home">
      {mark}
    </Link>
  ) : (
    mark
  );
}

export function Arrow({ className = "" }: { className?: string }) {
  return (
    <svg className={`arrow ${className}`} width="13" height="13" viewBox="0 0 14 14" fill="none" aria-hidden>
      <path d="M1.5 7h10.5M7.5 2.5 12 7l-4.5 4.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Check({ className = "" }: { className?: string }) {
  return (
    <svg className={className} width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden>
      <circle cx="8" cy="8" r="7.25" fill="currentColor" fillOpacity=".1" />
      <path d="m5 8.2 2 2 4-4.4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
